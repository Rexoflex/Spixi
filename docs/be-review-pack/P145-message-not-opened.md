# P145 · A MESSAGE THAT CANNOT BE DECRYPTED: NO EMPTY ROW, NO RECEIPT FROM THE APP, ONE ROW "A MESSAGE COULD NOT BE OPENED." (batch honesttick)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (the receive path: a wrong test would drop a READABLE message) | none: the batch only READS `StreamMessage.originalData` and `encryptionType`; no key, no handshake field, no crypto call | none: no verb, no push, no push value, no `spixi.*` key; the notice reaches the chat shell by the existing `addMessage` / load path | `OpenFailFlags.On` (`flagOpenFail`, absent = ON; a stored 0 acts only in dev mode; the tenth Developer row) | 6 min |

**Look here first:** `Spixi/Utils/OpenFail.cs` `take` (the order: the switch → the failure test, the ONLY step that falls
back to the old path → the sender and the outcome → the notice → one log line) · the one call in
`Spixi/Network/StreamProcessor.cs` `receiveData` (after the null-payload return, before `int channel` and the switch) ·
`Spixi/Utils/OpenFailRules.cs` `decide`.

**DECISIONS:** rulings 2333 (1), 2403, 2404, 2474 (quoted in the batch's prompt; the batch's rows #2449 onward) · the
research `rekeyres` (option C) · #981 / #983 (the empty row is not drawn, its read bookkeeping runs) · #1231 (the one-byte
system ids, the id gate) · #1312, #1478 (own switch, old path = the fallback).

## What and why
Your `CoreStreamProcessor.receiveData` goes on with the CIPHERTEXT when `message.decrypt` fails for any friend that is not
`Temporary` (`:733–:756`); `new SpixiMessage(ciphertext)` then gives `type = chat` with `data = null` (the constructor's own
catch, about half the time) or a random invalid type. Since 2026-08-28 (`67c146ce`, the F3 guard `safeString`) the
redesign's `case chat` stored that as an EMPTY row under the message id and sent a received receipt for it
(`StreamProcessor.cs:771`, `:779`); with the chat open it also sent a `msgRead` for the empty row (#983's bookkeeping,
`SingleChatPage.xaml.cs:7146` → `:7312–:7316`). The legacy app did neither (`GetString(null)` threw into the outer catch). So
the sender saw two grey ticks — two green with the chat open — for a message the receiver never saw, and the empty row
blocked a later readable copy of the same id as a duplicate (`FriendList.addMessageWithType`, "already in message list").
We introduced it; the security handover gate asks for the fix before the handover.

## What is new
1. **The failure test** (`OpenFailRules.decryptFailed`): after `base.receiveData`, `encryptionType != none` and
   `originalData == null`. `StreamMessage.decrypt` sets `originalData` only when `MessageCrypto.decrypt` answered non-null
   (`StreamMessage.cs:524–:538`); nothing else writes it. An unencrypted message (a request, a bot's signed message) is
   never "failed". A throw while the test is made → the old path.
2. **When it failed** (switch ON): `receiveData` returns before its switch. Nothing is stored under the message id, the app
   sends no received receipt (and so no `msgRead` can follow for it); a later readable copy of the same id is stored.
3. **The notice:** only for a known, approved, normal 1:1 contact (`type Normal`, not a bot, `approved`, `state Approved`, no
   group sender — the app's house rule) whose packet asks a receipt (`requireRcvConfirmation`: content messages; a receipt
   and typing do not), and only when the chat's newest row (`metaData.lastMessage`) is not the notice already: ONE row
   through `Node.addMessageWithType` (a `standard` row, channel 0, the receive time, not a local sender, the native text
   `chat-open-failed`), under a fresh id of 9 bytes (`8` + 8 random bytes). It notifies ("New Message") and counts as unread
   like a message (ruling 2403 (2)). It never takes a `msgRead` (the third argument of `PrivacyRules.sendsReadReceipt`).
   Every other sender: nothing (no row, no receipt) — the base already stored nothing for an unknown sender and sent no
   app receipt for a bot.
4. **The id is reserved:** `SystemLineRules.isReservedId` = one byte OR the notice shape; a peer's `chat` or `chatStream`
   with such an id is dropped before Core (also with the switch OFF), so the chat shell may match the row by its id alone.
   The shell draws it as the existing event chip with its OWN words (`openFailedLine`), never the row's stored text; a notice
   right after a notice is not drawn twice.

## The diff, in short
```csharp
// StreamProcessor.receiveData, after the null-payload return (one line; the file keeps 1,801 lines):
if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; }
int channel = spixi_message.channel;   // the base from here on
// OpenFail.take: switch OFF → false · try { failed? } catch { return false; } · not failed → false ·
//   then (a throw here → no notice, still true): sender, decide → Notice? Node.addMessageWithType(new 08… id, standard, 0, text)
//   · one log line · return true.
```

## What a hostile sender can do with it
A packet with a contact's address as its sender and random bytes as its body fails exactly like a real out-of-step
message (whether the relays or the push service check the sender address is not in the app's code). **Today (the base):**
each such packet stores an empty row, raises the unread count, may post a "New Message" notification and sends a receipt.
**With the batch:** ONE notice row and one notification per run of such packets (no second row while the newest row is
the notice), no receipt, nothing stored under the packet's id. The row names no message and no contact and carries no text
of the peer.

## The first packets of a new contact (batch `firstrow`, #2811–#2813, ruling 2756; the switch is the same)
**What a person saw:** right under "You are now connected with …" the row "A message could not be opened.", and no message of a person was lost.
**Why:** your accepting side asks a new contact for its nickname (`requestNickname`, `CoreStreamProcessor.cs:1850`). The answer (id `{5}`,
`rsa2`) stays in the asking side's queue until your receipt for it comes. When the accept arrives BEFORE that receipt, `handleAcceptAdd2` queues keys2 (id `{2}`, `:2001`) and then the nickname
again (`:2003`), now with the new chat keys. `PendingMessageProcessor` finds the old entry with the id `{5}` and writes into its place
(`:290–:293`), which is BEFORE keys2. The next pass sends the queue in order, so the nickname arrives before the keys and cannot be opened.
**The rule:** `OpenFailRules.coreOwnId(streamMessage.id)`: a packet with a ONE-byte id (yours: 0 to 6 and 11 to 14) never writes the notice. The
id stands in the readable header, so no key, no handshake field and no guess is needed, and there is no race with keys2. Nothing else
changes: no row under the id, no receipt by the app, the same `core-receipt` value and the same log line (it says `notice=0`). A message
of a person has a 16-byte id and keeps its row. Switch OFF: the old path, as before.
**Not taken, "no notice while there are no keys":** a chat message that waited in the queue goes out before keys2 too, and your receipt
switch (`:931–:932`) confirms up to about half of such packets (the ciphertext reads as a random type), so the sender drops a message that nobody
saw. That row is true and stays.
**Proof:** your classes at `097341a`, compiled and run (`receiveData`, the add handshake, the queue; the crypto library, the network and the
wallet were stand-ins; the first nickname not confirmed before the accept): the nickname before keys2 was not opened in 60 of 60 adds, row before 60, after 0; a chat message in the same place
kept its row in 60 of 60, and with the receipts delivered it was gone for good in 26 of 60 (30 of 60 in a second run). Tests:
`OpenFailRulesTests` (3 new), `pins-firstrow/a-rule`, `breaks-a`.
**Ask (yours, no change here):** OPENFAIL-6 in `core-asks.md`: keys2 before any packet that needs the new keys. The nickname that is confirmed
but not opened is dropped by the sender too, so the contact can show its address or its old name until the next change; the root cause is yours.

## Known and accepted (v1)
- **Core's own receipt stays** for a random type (`CoreStreamProcessor.cs:915–:933`, `default`): about half of the failures
  still confirm on the sender's side. Only Core can stop it (Core ask: return on a failed decryption for every friend and send
  no receipt). The log line says `core-receipt=1` when Core's switch sent one.
- **The app cannot tell what an unreadable packet was:** a content message, an edit, a reaction, a delete, a nickname, an
  avatar, a file part or a `msgRead` of the contact all ask a receipt, so each counts as "a message" (one row per run).
  Since `firstrow` a nickname and an avatar do not count (their one-byte id); the others still do.
- **An empty row that an older build stored stays** (no migration): it is not drawn in the chat; the chat list may show it as
  the last message with an empty preview; when its chat opens while it is unread, it still gets one `msgRead` (the base's
  bookkeeping of an empty row, #983).

- **An encryption code outside the enum counts as "failed":** your `MessageCrypto.decrypt` answers null for it, and the base
  then read the payload as PLAINTEXT under the contact's address (your `receiveData` tests only `== none` at `:766`); with the
  switch ON the app drops it (no honest client sends such a code). Core ask: refuse an unknown code.
- **Your Core acts on a failed packet before the app sees it:** a failed ChaCha-Poly decrypt returns null without a throw, so
  the SENDER chooses the bytes your `receiveData` parses, and with a `spixi1` / `spixi2` header the signature tests of nick, avatar, `msgReaction` and the four transaction types are skipped (the handshake types keep theirs; `msgReceived` has none).
  Core sets the nickname from the payload (`:1029`), runs `handleMsgReceived` / `handleMsgRead` (`:1139`, `:1151`: our pending
  message is removed and marked delivered / read), answers `getNick` / `getAvatar` / `transactionSendRequest`, and runs
  `msgDelete` / `msgReaction`; only the app's half of them no longer runs. Inherited since `1ca0c6c`; Core asks OPENFAIL-1.
- **The app's test depends on a Core side effect:** `originalData` set exactly when `decrypt` succeeded. Core ask OPENFAIL-4:
  keep it, or expose the decrypt result.
- **One row per run is check-then-act:** two packets of one contact at the same moment on two receive threads can write two
  rows (bounded by the connection count); the chat shell draws one.
- **The reserved id holds with the switch OFF too** (the shell's id gate is unconditional).

## Logs
`[FLAGS] openfail on=<0|1>` once per start; per handled packet ONE line
`[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=<0|1> core-receipt=<0|1>`; a failed
notice write `[OPENFAIL] the notice was not written (<exception type name>)`. No id, no address, no text. Core's own lines
("Error in chacha decryption …", "Exception occurred while trying to construct SpixiMessage …") are unchanged.

## What a reviewer checks
- That the failure test cannot be true for a message Core decrypted (every path to the app's `receiveData`: the live socket,
  the push fetch `OfflinePushMessages.cs:165`, a bot room, a group).
- That with the switch OFF `receiveData` is the base line for line (`take` returns `false` first).
- That nothing in `OpenFail.cs` sends anything (no receipt, no `msgRead`, no store under the packet's id).
