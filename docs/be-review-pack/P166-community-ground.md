# P166 · THE GROUND OF THE COMMUNITY ROOMS (no switch; no user can see it; NOT to be merged yet)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM: hooks in the receive path, the message list, the start and the stop of the node, on lines that every chat runs | no key, password, seed or signing code; `ixian:signSend:` to a group is refused before its dialog | none: no verb, push or argument is new or changed | none: with no community room on the device each hook ends at one question | 15 min |

**Look here first:** `Spixi/Community/CommunityGuard.cs` (the questions) · `CommunityStore.cs` and `CommunityState.cs` (one gate for the rows of a
room, the write, the state file) · `CommunityApp.cs` (start, stop, background, low memory) · the hooks: `git diff <base> -- Spixi/Network Spixi/Meta Spixi/Utils`.

**Contract:** `docs/contract-commb1.md`. **The branch stays apart** (`work/commb1`): it is not merged and no build of it goes to a tester before the owner says so.

## What it is
A community room is a LOCAL group friend with a mark in `supportedProtocols`. The app makes none yet: `CommunityRooms.make` has no
caller. This packet holds what must be there before the first one is made.

1. **The guards.** A packet that names a local room is dropped before the base call of `receiveData`; a message for one is dropped after it;
   a presence for one is ignored; a received list of capabilities is never written into a room, and the room word is taken out of a received
   list (only this word). A room has no capabilities, and no question about it goes to the network. A room that is not whole is finished from its mark
   at each start.
2. **Read-only.** For a room each place that sends, or changes a row, stops before its first local change: text,
   edit, file, picture, voice, mini app, reaction, delete, report, kick, ban, group photo, tip. Mute is local. A payment, a tip, an edit and a cancelled invite are answered; the other places stop without a word to the page until the room gets its page. A room counts as a room of
   strangers, as a bot room does, for media, voice, apps, edit and read receipts.
3. **Money.** `ixian:signSend:` refuses a group as the payment or the routing address, at the pages and in `SPayments.handleSignSend` (two times: before the
   resolve and after it), with the answer `signSendResult fail`. Tips in a private group stay.
4. **The rows of a room.** One gate for each room and one queue for each community contact. Every row comes in through one function that gives it a rising stamp.
   A write is: flush, ask, flush, then a look at the disk: the newest row and each changed row with a number. An old row is read, changed and written inside the gate. A new state is
   saved only after the rows were read back from the disk; "delete history" writes the present state again without one.
5. **`Node.addMessageWithType` in two methods.** The second half (unread count, the open page, the chat list, the notice, the sound) is `noticeMessage`. The text did not
   change; every chat runs it.

## Threads
Order of the locks: gate → flush → messages of the friend → list → files → reactions. The UI thread never takes the gate: `loadMessages` of a room goes to the queue. Nothing
inside the gate waits for the UI thread. `Node.stop` waits at most 1 s for all rooms together, before the storage stops.

## What a chat that is no community passes now
- `receiveData`: one test of an array length. `handleAppProtocols`: one search for a word in a received list.
- Each hook of a page: `friend.type == Group`, then a search in the list of capabilities (for a private group: an empty list).
- `Node.stop`, the background, low memory, "delete history" of all chats, a new nickname: one look at an empty list, then the old call.
- A payment: two questions for a group. "Add a contact": one search in an empty list.
- `node scripts/pins-commb1/undo.mjs <base>`: with the hooks out, all 13 changed files are the base files byte for byte.

## Risk
- The hooks stand on lines of `SingleChatPage`, `HomePage`, `ContactDetails` and `Node`; ⚠ these files are UNCOMPILED here. The CI of the pull request is the first compile.
- The text "This chat starts here" is a fixed English text until the room gets its texts.
- A page load that waits in the queue at the stop of the node is left; the page loads again when it is opened.
- The background on an iPhone is not checked.

## How to check
- `node scripts/run-csh.mjs`: `CommunityTests` (10). `node scripts/pins-commb1/breaks.mjs`: its 17 breaks.
- `node scripts/run-pins.mjs pins-commb1/a-ground`: the hooks, every send and pay call with its reason, the read-only places; its breaks run inside.
- `docs/walk-commb1.md`: the other chats, on a device. Not yet.

## Your read
Is one second the right limit for the stop of the node?
