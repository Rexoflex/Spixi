# Agent contract — honesttick (a message that cannot be opened: no empty row, no false receipt, one honest row)

File name: `docs/contract-honesttick.md`. Written by the lead (Claude Opus) before any agent started. Prompt: the project
doc `claude/session-honesttick-prompt.md`. Rulings quoted there (not in the repo): #2333 (1) (option C of the research
`claude/contact-rekey-research-2026-12-02.md`, before the launch), #2403 (the row text, a notification and an unread
mark, the chat page size limit), #2404 (only this fault), #2474 (the go; it confirms the five proposals (a)–(e) of the
prompt). Number blocks: DECISIONS #2449–#2460 · lessons L400–L402 · packet P145. Mission Control session `honesttick`,
items `n-20261202-undecryptable-false-ticks`, `n-20261122-chat-page-size-ceiling`.

## 1 · Base
- Tree: `work/honesttick` @ "Merge pull request #43 from Rexoflex/work/train6" (`0152059d`) · baseline: `smoke test
  CLEAN — 8261 pass` (expected; measured by the lead) · CSH 1269 · app C# code lines 65,561 · tools: jsdom 29.1.1 ·
  eslint 10.14.0 · globals 17.14.0 · tree-sitter 0.25.1 · tree-sitter-c-sharp 0.23.5 (`npm ci`) · .NET SDK 10.0.116 ·
  `../Ixian-Core` @ `097341a`.
- Must hold for everyone: the PARAMOUNT isolation invariant · C# touches no risky parts · the frozen bridge (no new verb
  name, no new push name, no `spixi.*` key, no change of the bridge; #1312, #1478: own switch, old path = the fallback)
  · the security handover gate (every new log line: fixed words and 0|1 only — no id, no address, no content) · edit
  `src/`, never `Spixi/Resources/Raw/html` by hand · no commit, no push, no full smoke, nothing in Ixian-Core · R2 / R5 /
  R6: `Spixi/Network/StreamProcessor.cs` (1,801 lines) and `Spixi/Pages/Chat/SingleChatPage.xaml.cs` (10,685 lines)
  must not grow by ONE line — make room inside the same file (shorten a comment near the edit; never a code line) ·
  the word of the batch name is not an identifier, a file name or a comment word of app code: the code is named
  `OpenFail…`.
- ★ L153: while the file `/home/claude/SMOKE_RUNNING` exists, EXECUTE NOTHING (no node, no dotnet, no generator): read
  and write only, then poll with `sleep 60` until the file is gone.

## 1a · The mechanism as it is (read 2026-12-13 on `0152059d`; Core @ `097341a`)
- Core `CoreStreamProcessor.receiveData` (`:644`): the contact's keys are used (`:696–:713`); `message.decrypt(...)`
  (`:733`) fails → only a `Temporary` friend gets a second try and `return null` (`:735–:756`); any other sender goes on
  with the CIPHERTEXT. `new SpixiMessage(ciphertext)` (`:761`): about half the time the constructor throws (a negative
  length) and its own catch sets `type = chat`, `data = null` (`SpixiMessage.cs:129–:135`); otherwise the type is a random
  invalid code. Core's receipt switch (`:915–:933`): a random type → `default` → `sendReceivedConfirmation` at once
  (the `default:` label `:931`, the call `:932`; `friend == null` → no receipt, `:1614`); `chat` / `chatStream` wait for the app. The main switch returns a
  `ReceiveDataResponse` for `chat` (`:966–:985`) and for a random type (`default`).
- ★ THE FAILURE TEST (research question 5, read in Core at `097341a`): `StreamMessage.originalData` is set ONLY when
  `decrypt` succeeds (`StreamMessage.cs:524–:538`: `originalData = data` at `:533`, after `MessageCrypto.decrypt`
  answered non-null); no other line of Core or of the app writes it (grep: `StreamMessage.cs:119` the field, `:526`,
  `:533`). So after `base.receiveData`, `message.encryptionType != none && message.originalData == null` is true EXACTLY
  when the decryption failed. An unencrypted message (`none`: a contact request, a bot's signed message) is never
  "failed".
- Header facts (not encrypted): `StreamMessage.requireRcvConfirmation` is `true` for every message sent by
  `sendSpixiMessage` (chat, edits, reactions, deletes, `msgRead`, avatar, nickname, files — `CoreStreamProcessor.cs:300–:307`)
  and `false` for a received receipt (`:1641`, `:1660`) and for typing (`sendTyping`, `:2905`).
- The app (`Spixi/Network/StreamProcessor.cs`): `receiveData :341` → `base.receiveData :349` → presence (`:363–:378`) →
  the null-payload return (`:421–:425`) → `int channel = spixi_message.channel;` (`:426`) → the switch. `case chat`
  (`:760–:781`): the reserved one-byte id drop (`SystemLineRules.isReservedId`, `:764`), then
  `Node.addMessageWithType(message.id, standard, …, safeString(spixi_message.data) …)` (`:771`; `safeString` `:1723` reads
  null as "") stores an EMPTY row, and `sendReceivedConfirmation(friend, message.id, …)` (`:779`) for a non-bot friend —
  also when Core refused the row as a duplicate. A random type matches no case of the app's switch.
- `Node.addMessageWithType` (`Spixi/Meta/Node.cs:1172`): Core stores the row (`FriendList.addMessageWithType`: a contact
  that is not in the list → nothing; an id already in the in-memory list → "already in message list", nothing); the
  unread count rises by `UnreadRule.countsAsUnread` (a `standard` row from the peer, not a system-line id, chat not on
  screen); `UIHelpers.insertMessage`; a local notification "New Message" when the app is not in front or the chat page is
  not open (not for ids {4} {5} {7}; `SNotificationPrefs.shouldNotify`).
- `SingleChatPage.insertMessage` (`:7140–:7148`): an empty standard row is not drawn (#981) but
  `updateMessageReadStatus` (`:7284–:7317`) still runs: with the app in front, the row is marked read and a `msgRead` is
  sent (`:7312–:7316`, unless read receipts are off, a bot, or the added-to-group line {7}). The same runs for each of the
  last 50 rows when the chat opens (`updateMessagesReadStatus`).
- The chat shell (`src/shells/chat.html`): the system line look = the centred event chip (`buildEventRow`,
  `.chat-event__chip`), chosen by `acceptedEventMatch(text, id)`; the {7} line is gated on its id ALONE (`'07'`), its
  text shown as `textContent`. A one-byte id is reserved (`SystemLineRules.isReservedId`): C# drops a peer's chat or
  chatStream with one, so the id gate is sound.

## 1b · The state table of the BASE (a packet that Core hands to the app after a FAILED decryption)
| Sender (Core's `friend`, `groupSenderAddress`) | Type the app sees | Stored | "received" receipt | Chat / chat list | Notification · unread | Read bookkeeping |
|---|---|---|---|---|---|---|
| Known, approved, normal 1:1 contact | `chat` | an EMPTY row under the message id | YES, by the app (`:779`) — `rsa2` (readable) unless our record is at status 3, protocol 1 | nothing drawn · the list shows the row with an empty preview | YES "New Message" · +1 | YES: `msgRead` with the chat open and the app in front |
| the same | random | nothing | YES, by Core (`:931`) | nothing | none | none |
| Contact that is not approved / a request (`!approved` or `state != Approved`) | `chat` | an EMPTY row | YES, by the app | nothing drawn · list row (request feed rules) | YES · +1 | as above |
| the same | random | nothing | YES, by Core | nothing | none | none |
| Unknown sender (`friend == null`) | `chat` / random | nothing ("isn't in our contact list") | none (`friend == null`) | nothing | none | none |
| A bot room (`friend.bot`; bots send unencrypted, so only garbage fails) | `chat` | an EMPTY row | none (the app skips bots; Core skips bots) | nothing drawn | YES if the room notifies · +1 | YES, no `msgRead` (bot) |
| A group path (`groupSenderAddress != null`: a bot room member) | `chat` | an EMPTY row in the room | none | nothing drawn | as the room | as the room |
| any | Core's own group branch (a garbage group address) | nothing — Core returns null before the app (with its own receipt for a non-group type) | Core | nothing | none | none |

## 1c · The NEW state table (switch `flagOpenFail` ON, the decryption FAILED)
| Sender | Type | Stored | Receipt by the app | Notice row | Notification · unread | Read bookkeeping |
|---|---|---|---|---|---|---|
| Known approved normal 1:1 contact, header asks a receipt, the newest row of the chat is NOT the notice | `chat` / random | nothing under the message id | none (Core's own for a random type stays: known, v1) | ONE row "A message could not be opened." (a new 9-byte id `08…`) | YES, like a message ("New Message" · +1) | the notice is marked read when seen; NEVER a `msgRead` for it |
| the same, the newest row IS the notice | any | nothing | none | none (proposal (c)) | none | none |
| the same, header asks NO receipt (a receipt, typing) | any | nothing | none | none | none | none |
| Not approved / unknown / bot / group path | any | nothing | none | none (proposal (d)) | none | none |
Switch OFF, or the decryption did not fail (or the test cannot be made: an exception) → the base path, line for line.
A later READABLE copy of the same message id is not a duplicate any more (no empty row holds the id) → stored and shown.

## 1d · Exceptions and known limits (recorded after #46 round 1)
- **Not behind the switch:** the wider reserved id (`SystemLineRules.isReservedId`: a peer's `chat` / `chatStream` with a
  9-byte id starting with 8 is dropped) holds also with `flagOpenFail` OFF. The shell's id gate is unconditional, so the
  drop must be too (a hole-closing part in the style of #1321 / #1467; a real Spixi id is a 16-byte GUID). Also not behind
  the switch: the read-receipt line (`SingleChatPage.xaml.cs:7311`) — a peer's payment, file, call or app row sent with a
  9-byte `08…` id gets no `msgRead` (the peer only harms itself). Everything else: OFF = the base path, line for line.
- **"Failed" includes an encryption code outside the enum:** `MessageCrypto.decrypt` answers null for it, so the base
  read the payload as plaintext under a contact's address (inherited, Core `1ca0c6c`); with the switch ON it is handled as
  unreadable (no honest client sends such a code). Core ask in P145 and the BE addendum.
- **Core acts on a failed packet before the app sees it** (inherited since Core `1ca0c6c`; also with the switch ON). A failed
  ChaCha-Poly decrypt returns null without a throw (`Crypto/CryptoLibs/BouncyCastle.cs:565–:587`), so the SENDER chooses the
  bytes that Core parses (`CoreStreamProcessor.cs:761`), and with a `spixi1` / `spixi2` header seven signature tests are skipped
  (`:1008–:1010`, `:1072–:1074`, `:1370–:1372`, `:1432–:1434`, `:1463–:1465`, `:1480–:1482`, `:1509–:1511`: nick, avatar,
  `msgReaction` and the four transaction types; the handshake types keep their unconditional test, `:1164`, `:1191`, `:1220`,
  `:1253`, `:1278`, `:1303`): for those seven types an encrypted header that fails to decrypt is handled as that contact's
  message without a signature test; `msgReceived` has none at all (`:1137–:1139`). Core then sets the contact's nickname from
  the payload (`:1029`), runs `handleMsgReceived` / `handleMsgRead` (`:1139`, `:1151`: our pending message is removed and marked
  delivered / read, and a one-byte id moves `handshakeStatus` (`:525–:529`, `:540–:546`) — a false tick of the kind this batch is about; it needs a message id, which a relay sees), answers
  `getNick` / `getAvatar` (`:993`, `:1057`) and `transactionSendRequest` with an address (`:1445`), and runs `msgDelete`
  (`:1357`) and `msgReaction` (`:1389`). The app's UI half of these no longer runs for a failed packet (an open chat shows the
  old state until it is opened again). With the switch OFF, as at the base, the app also stores a chosen chat text or payment
  request under the contact's address (`StreamProcessor.cs:752`, `:771`). Root cause Core's (OPENFAIL-1;
  `n-20261202-core-continues-after-decrypt-fail`).
- **One-per-run is check-then-act:** packets of one contact that arrive at the same moment on two receive threads can write
  two notices (bounded by the connection count); the chat shell draws one. A failed packet that Core handles as a reaction
  (above) moves `lastMessage` to a reaction row (`CoreStreamProcessor.cs:1690`) before the app sees it, so it gets its own notice
  (bounded by Core's reaction rules and a known message id; the base gave a row and a notification per packet).
- **The chat shell hides a notice that follows a notice** (the drawn row before it is a notice): its day separator and,
  when it is the unread boundary, the "Unread messages" divider go with it; a live hidden notice while scrolled up adds one
  to the chevron count (cleared at the bottom). It needs a row removed between two notices or a re-ordered time.
- **Log:** `core-receipt` is computed for a contact or a request; a real Group friend with a default type (reachable only
  with a crafted packet) logs 0 although Core sent one. The existing drop lines in `receiveData` still say "a reserved
  one-byte id" for the 9-byte shape too (the file allows only the one call). One `[OPENFAIL]` line per handled packet, no
  rate limit (fixed words; the log rotates).

## 1e · Core's own packets (batch `firstrow`, 2026-12-23, ruling 2756; it adds a column to § 1c, § 1c stays as it is)
A packet that failed to decrypt, switch ON, has one more input: **Core's own = the header id is ONE byte** (`OpenFailRules.coreOwnId`; 0 request,
1 accept, 2 keys, 3 / 4 the asks for nickname / picture, 5 nickname, 6 picture, 11 to 14 bot room). The id is not encrypted.
| Sender | Header id | Stored | Receipt by the app | Notice row | Notification · unread | Log |
|---|---|---|---|---|---|---|
| any row of § 1c | not one byte (a message of a person: 16 bytes) | as § 1c | as § 1c | **as § 1c** | as § 1c | as § 1c |
| known approved normal 1:1 contact, a receipt asked, the newest row is not the notice | one byte | nothing | none (Core's own for a random type stays) | **none** (was ONE row) | none | the same line, `notice=0` |
| every other row of § 1c | one byte | as § 1c | as § 1c | none, as § 1c | none | as § 1c |

- **Also with keys here:** a nickname or picture packet that fails because the two sides hold different keys writes no row either (no message
  of a person is lost). The next chat message that fails writes it.
- **No race:** the input is read from the packet, not from the contact. Keys that arrive on another thread between the failed decrypt and
  the rule change nothing.
- **What a sender can do with it:** a contact that puts a one-byte id on its own unreadable message gets no row for it. It could do that before
  (`requireRcvConfirmation` = false), and a READABLE chat with a one-byte id is dropped too (`SystemLineRules.isReservedId`).
- **Still a row (known):** a packet with a 16-byte id that comes before the keys: a chat message (true: Core confirms up to about half of them, so
  the sender drops them), and also a file, a reaction, a read mark or the app's ask for protocols (`sendGetAppProtocols`), which cannot be told from it.

## 2 · Items and ownership (file scopes are disjoint)
| Item | Agent | Model (effort high) | Owns (files / folders) | Reads only | Owes | Scratch folder |
|---|---|---|---|---|---|---|
| A · C#: the rule, the branch, the switch, the native text, the harness | builder-a | opus | NEW `Spixi/Utils/OpenFailRules.cs` (pure) · NEW `Spixi/Utils/OpenFail.cs` (the glue) · `Spixi/Network/StreamProcessor.cs` (in place, no growth) · `Spixi/Pages/Chat/SingleChatPage.xaml.cs` (ONE line, in place) · `Spixi/Utils/SystemLineRules.cs` · `Spixi/Utils/SpixiFlags.cs` (own block + one `init` line) · `Spixi/Utils/SwitchRowRules.cs` (the tenth row) · `Spixi/Resources/Raw/lang/*.txt` (one key) · `scripts/csh/**` (NEW `OpenFailRulesTests.cs`, the csproj lines, `SwitchRowTests.cs` re-base, any csh test that counts the rows) · NEW `scripts/pins-honesttick/b-cs.mjs` + `breaks-b.mjs` · hashed / source pins of OTHER batches that hold a C# file of this row (re-base with a note, rule unchanged) | Core, Node.cs, UnreadRule.cs, DevPage.xaml.cs | csh tests for every row of § 1c + the readable-copy sequence + the id shape; b-cs with breaks | `/home/claude/scratch/a/` |
| B · the shells, the strings, the Developer row, the size ceiling | builder-b | sonnet | `src/shells/chat.html` (the smallest change) · `src/shells/dev.html` (one row) · `src/strings/**` (one key, every locale + drafts) · the built shells / locales / bundles by the generators (`extract-strings` → `build-locales` → `build-strings-iife` → `build-demo-bundle` → `build-shells`) · `docs/i18n-strings.md` (if the generators or a pin ask for it) · the `CHAT_KB_CEIL` line and ONE registration line in `scripts/smoke-test.mjs` · NEW `scripts/pins-honesttick/a-shell.mjs` + `breaks-a.mjs` · the Developer-row pins of other batches that count the rows (re-base to ten rows, rule unchanged) · `scripts/pins-walkauto/a-auto.mjs` (`NOT_AUTO` + the derived counts) · `docs/renders/openfail/` (two PNGs) | Spixi C# | a-shell with breaks; re-based dev pins green; renders light + dark | `/home/claude/scratch/b/` |
| — | lead | — | `docs/**` records, the walk sheet, the gate docs, P145 | | | |

## 3 · Interfaces between items (the only way two items meet)
| Name | Shape | Provider | Consumer |
|---|---|---|---|
| The notice id | 9 bytes: `[0] = 8`, `[1..8]` = 8 random bytes (`RandomNumberGenerator`); hex on the bridge = `08` + 16 lowercase hex characters (`Crypto.hashToString`). `SystemLineRules.isOpenFailNoticeId(id)` = length 9 and `[0] == 8`. `SystemLineRules.isReservedId(id)` = length 1 OR that shape (so C# drops a peer's chat / chatStream with it — the shell's id gate is sound). `UnreadRule.isSystemLineId` is NOT changed (the notice counts as unread and notifies, #2403 (2)) | A | B (regex `/^08[0-9a-f]{16}$/` on the row id) |
| The row as C# stores it | `Node.addMessageWithType(noticeId, FriendMessageType.standard, friend.walletAddress, 0, <native text of key chat-open-failed>, false, null, 0, fireLocalNotification, alert)` — channel 0, the receive time, not a local sender; the shell gets it by the normal `addMessage` push (no new push) | A | B |
| The words | en-us: `A message could not be opened.` · de-de: `Eine Nachricht konnte nicht geöffnet werden.` · fr-fr: `Un message n’a pas pu être ouvert.` (use the apostrophe the file already uses) · es-co: `No se pudo abrir un mensaje.` · it-it: `Non è stato possibile aprire un messaggio.` · pt-br: `Não foi possível abrir uma mensagem.` · ru-ru: `Не удалось открыть сообщение.` · cn-cn: `有一条消息无法打开。` · ja-jp: `メッセージを開けませんでした。` · id-id: `Sebuah pesan tidak dapat dibuka.` · lt-lt: `Žinutės atidaryti nepavyko.` · sl-si: `Sporočila ni bilo mogoče odpreti.` · sq-al: `Një mesazh nuk mund të hapej.` · sr-sp: `Poruka nije mogla da se otvori.` Native key `chat-open-failed` (A, `lang/*.txt`: the stored text, so the chat list shows it); shell key `openFailedLine` (B, `src/strings`: the chip draws THESE words, never the row's stored text) | A, B | — |
| The switch | `OpenFailFlags.OnKey = "flagOpenFail"`, `OpenFailFlags.On` (absent = ON; a stored 0 acts only in dev mode, `S16PassRules.effectiveFlag`; a throwing store = ON), read once in `SpixiFlags.init` right after `AddAgainFlags.read();`, its line `[FLAGS] openfail on=<0|1>` | A | B (walk), lead |
| The Developer row | name `openfail`, the TENTH row of `SwitchRowRules.Rows` and of `SWITCH_ROWS` in `src/shells/dev.html`, after `addagain`; label `Chat: a message that cannot be decrypted stores no empty row and sends no receipt; one row "A message could not be opened." — flagOpenFail (next start)`; `NOT_AUTO` gets `openfail` (the adb walk does not set it; no file under `scripts/device/**` changes) | A (C# row), B (shell row, pins) | — |
| The log line | one line per handled packet, fixed words and 0 \| 1 only: `[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=<0|1> core-receipt=<0|1>`; a failed notice write: `[OPENFAIL] the notice was not written (<exception type name>)` | A | lead (walk W-FAULT) |

### Item A — what to build (C#)
1. `OpenFailRules` (pure: no MAUI, no Friend, no Node; csh compiles it): `decryptFailed(bool encrypted, bool decrypted)`;
   `enum Sender { Contact, NotApproved, Unknown, Bot, GroupPath }` with `senderOf(bool known, bool bot, bool normalApproved,
   bool groupPath)` (a group path wins over everything; then unknown; then bot; then contact / not approved); `decide(bool
   switchOn, bool failed, Sender sender, bool chatType, bool wantsReceipt, bool newestIsNotice)` → an `Outcome` with
   `OldPath`, `Store`, `Receipt`, `Notice`, `Notify` (notification + unread), `ReadBookkeeping`, `CoreReceipt` (Core
   already sent its own receipt: not `chatType`, `wantsReceipt`, sender Contact or NotApproved); `noticeId(byte[] eight)`;
   `logLine(bool notice, bool coreReceipt)`. Lean: the R1 budget is +70 app C# code lines for the whole batch.
2. `OpenFail.take(ReceiveDataResponse rdr, bool fireLocalNotification, bool alert)` → `bool` (true = handled, the caller
   returns `rdr` at once): the failure test inside a try (an exception → `false`, the old path); `decide`; for `Notice`
   the row above; one log line; never throws out. With the switch OFF it returns `false` before it reads anything else.
3. `StreamProcessor.receiveData`: ONE call, right after the null-payload return (`:421–:425`) and before
   `int channel = …` (`:426`): `if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; }` on one line, the
   file's line count unchanged (shorten the nearest comment). Nothing else in the file changes.
4. `SingleChatPage.xaml.cs :7311`: the third argument of `PrivacyRules.sendsReadReceipt` also true for the notice id
   (same line, no new line). Nothing else.
5. `SystemLineRules`: the notice shape and `isReservedId` (§ 3). The switch block, the `init` line, the tenth row.
6. csh: every row of § 1c (each output), the switch OFF and the not-failed rows (→ `OldPath` only), the sender order, the
   id shape and `isReservedId` (one byte · nine bytes `08…` · nine bytes not `08` · 16 bytes · null), the readable-copy
   sequence (a fake store: a failed copy of id X stores nothing under X; a readable copy of X → `OldPath` → stored),
   the log line (fixed words, no digit other than 0 | 1). Each test file in `csh.csproj`.
7. `scripts/pins-honesttick/b-cs.mjs` (source text; limits stated in its head): the one call in `receiveData` and its
   place (after the null-payload return, before the switch and before every `addMessageWithType(message.id`); the line
   counts 1,801 and 10,685; `OpenFail.take` reads the switch first and returns `false` on an exception of the test;
   the failure test is exactly `encryptionType != none` and `originalData` (`!= null` → not failed); the notice is
   written only through `Node.addMessageWithType` with `standard` and channel 0; no `sendReceivedConfirmation`, no
   `msgRead` and no `message.id` store in `OpenFail.cs`; the `sendsReadReceipt` line; `isReservedId`; the switch block,
   `[FLAGS]` line, the tenth row; the log lines hold no id / address / text; no new verb, push name or `spixi.*` key.
   `breaks-b.mjs`: one break per row, each red for its reason (#802).

### Item B — what to build (shells)
1. `chat.html`: the notice row draws as the existing event chip (no new component, no new CSS rule if avoidable), gated
   on the id ALONE (`/^08[0-9a-f]{16}$/`), glyph `lock`, its words `window.SL.openFailedLine` (fallback the en-us words)
   as `textContent` — NEVER the row's stored text; a notice row whose previous DRAWN row is a notice is not drawn a
   second time (§ 1d); the comments short (shipped bytes).
2. `dev.html`: the tenth row (§ 3). Re-base every pin that counts the Developer rows (nine → ten; rule unchanged, a note).
3. Strings: `openFailedLine` in every locale (§ 3 words), the generators in order, both `--check` gates.
4. `CHAT_KB_CEIL`: raise it by the MEASURED growth of the built `chat.html` (characters, rounded up to a whole KB), and
   state the old value, the new value and the measured characters in the line's comment (short).
5. `scripts/pins-honesttick/a-shell.mjs` (behaviour on the BUILT `Spixi/Resources/Raw/html/chat.html`, jsdom): the
   notice id draws ONE event chip whose text is exactly the ruled words in the light AND the dark theme; a hostile stored
   text (`<img src=x onerror=…>`) changes nothing (no element, the ruled words); the same text with a 16-byte id draws a
   normal bubble; a one-byte id other than `07`, and `08` + 15 / 17 hex, draw no chip; a second notice row right after
   the first adds no second chip, a notice after a normal row does; the tenth Developer row of the BUILT dev shell
   (label, aria, one `ixian:devflash:openfail:<1|0>` per tap); `NOT_AUTO`. `breaks-a.mjs`: one break per row.
   Register `a-shell` and `b-cs` in ONE line of `scripts/smoke-test.mjs` (the renewkeys line is the model).
6. Renders: `docs/renders/openfail/notice-light.png`, `notice-dark.png` from the BUILT shell in headless Chrome
   (`/usr/bin/google-chrome`), the chip between two bubbles.

## 4 · What each agent returns
- The list of files it CHANGED (the lead copies back only these).
- Per pin: the command, the green output line, the break it made, the red line with the failing key.
- What it could not prove (⚠ C# UNCOMPILED, unrun, not rendered).
- Anything it saw outside its scope: a note, not a fix.

## 5 · Integration order and checks (the lead)
1. Copy back per agent → the FULL pipeline (bundle BEFORE shells) → the `--check` gates → cs-syntax-check → size-check.
2. The smoke registration line: the scope it landed in; grep the smoke for the tokens of every edited line (L84).
3. The full smoke (one at a time, L153) + CSH → the #46 loop until CLEAN (Claude Fable 5.2: the security-only pass and
   `Spixi/Network/StreamProcessor.cs`; Claude Opus: every other reader) → the export docs → commit, ONE push, read back.

## 6 · Stage 2 (R4, #1963 (8))
| Switch | Old path (file:line ranges) | Plumbing | Pins |
|---|---|---|---|
| `flagOpenFail` (`OpenFailFlags.On`) | none to delete: OFF = `OpenFail.take` returns `false` and `receiveData` runs as before; stage 2 deletes the flag read and the OFF branch of `OpenFail.take`, the block in `SpixiFlags.cs`, the tenth Developer row (`SwitchRowRules.cs`, `dev.html`), `NOT_AUTO`'s `openfail` | `[FLAGS] openfail` line | the switch rows of `b-cs` / `a-shell`, csh `OldPath` rows for OFF |

## 7 · Escalation log
| Item | Attempt | Model | Result | Next |
|---|---|---|---|---|
