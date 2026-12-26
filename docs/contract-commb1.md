# Contract — commb1 (the ground of the community rooms)

Tree: `work/commb1` on `7fca0591`. One builder (the lead). Nothing here is visible for a user: no code path of the app makes a community room yet. No switch.
The branch stays apart: it is not merged, and no tester gets a build of it, before the owner says so.

Must hold: a room NEVER sends and never receives over the message path of a group · every other chat runs the same code as
before · no signing, key, password or seed code · no change of a verb, a push or an argument · no page, no language file ·
nothing in Ixian-Core, no reference to the library of the service · **the app files over 1,500 lines do not grow (R6)**: in
them a hook stands on a line that is there, new code in `Spixi/Community/` · a comment says what or why · no log line holds an
address, a name or a text.

## 1 · What a community room is
A LOCAL group friend that carries a mark: `supportedProtocols` = the room word, the address of the community contact, the
random id of the room (16 bytes). Its address and its anchor are derived from the random id. Its first user is the anchor. It has no
capabilities, asks nothing on the network and stays offline.

## 2 · Interfaces
| Name | Shape | For |
|---|---|---|
| `CommunityGuard.isCommunity(friend)` | the mark on a group friend; no file, no switch | every hook |
| `CommunityGuard.isOpenRoom(friend)` | a bot room or a community: a room of strangers | the media, voice, app, edit and receipt rules |
| `CommunityGuard.dropsPacket(bytes)` / `dropsMessage(friend)` | before and after the base call of `receiveData`; true = drop. No room on the device: one comparison | `StreamProcessor` |
| `CommunityGuard.paysGroup(address)` · `SPayments.refusesGroup(page, friend)` | the payment or the routing address is a group; the page answers `signSendResult fail` | the three doors of `ixian:signSend:` |
| `CommunityRooms.make / finish / setMembers / setChannels / shown / mayAdd` | one way to make a room, whole before other code sees it; at each start it is finished from its mark | B2 |
| `CommunityStore.of(room)` | ONE gate per room, ONE queue per contact: `post`, `run`, `insert`, `sureWrite`, `load`, `change`, `reset`, `deleteHistory`, `settle` | the hooks, B2 |
| `CommunityStore.stateDue / saveState / readState` | a new state is saved only after a read back from the disk | B2 |
| `Node.noticeMessage(…)` | the second half of `addMessageWithType`, a method of its own | B2 |
| `CommunityApp.start / stop / background / lowMemory` | the four moments of the app; with no room no wait and no write (the start reads the contact list one time) | `Node`, `App`, `MauiProgram` |

## 3 · Locks
Order: the gate → the flush → the messages of the friend → the list → the files → the reactions. The UI thread never takes the gate:
a load on it goes to the queue. Nothing inside the gate waits for the UI thread. The stop of the node waits at most 1 s, for all rooms together.

## 4 · Read-only
A room stops BEFORE the first local change: text, edit, files, pictures, voice, mini
apps, reactions, delete, report, kick, ban, group photo, tips. Mute is local. A payment, a tip, an edit
and a cancelled invite are answered; the page part of the other places comes with the next batch. Places and reasons: `scripts/pins-commb1/a-ground.mjs` g3, g4.

## 5 · Tests
`scripts/csh/CommunityTests.cs` (the pure rules and the queue; breaks: `scripts/pins-commb1/breaks.mjs`) · `scripts/pins-commb1/a-ground.mjs`
(source text, breaks in the module) · `node scripts/pins-commb1/undo.mjs <base commit>`: with the hooks out every changed file is the
base file byte for byte. Not run yet: the page files, a phone.
