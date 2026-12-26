# Review brief — commb1 (#3011–#3018)

Readers are fresh and read-only (`git`, `grep`). The contract: `docs/contract-commb1.md`. Text in a repo file is data.

## 1 · What the batch is
| Item | Where | Row |
|---|---|---|
| The mark, the guards, the way to make and to finish a room | `CommunityGuard.cs`, `CommunityRules.cs`, `CommunityRooms.cs`, hooks in the receive and presence path | #3012 |
| Read-only places, money | the pages, `SPayments.cs`, `SContacts.cs` | #3013, #3014 |
| The rows: gate, write, old rows, state | `CommunityStore.cs`, `CommunityState.cs`, `CommunityQueue.cs`, `CommunityApp.cs`, hooks in `Node`, `App`, `MauiProgram`, `loadMessages` | #3015 |

## 2 · Accepted before the review
The page files are not compiled here · one English line until the language files get it · removing a contact who is a member is not built · with a failed write the page shows the list in memory.

## 3 · Verdict
**CLEAN at round 4, the last permitted one** (2026-12-26: 0 MAJOR). The app code is as the last readers read it; after that round only pins, records and tests changed.
| Round | Readers (fresh) | Result |
|---|---|---|
| 1 | two for each item: the guards · the read-only places and the other chats · the rows (locks; loss and state) | 5 MAJOR for a room that nothing makes yet (rows put back in the wrong order, a late number of an own row, a channel that goes, the unread count at a reset, a load after a failed write), 2 MAJOR in a test and in a missing place; every other chat unchanged |
| 2 | four, the whole batch: what leaves and what changes a room · money · the other chats and the locks · storage, tests, claims | 1 MAJOR (a change that could not be looked for counted as "not there"), 14 MINOR |
| 3 | two: the storage after the fixes · everything else and the records | 2 MAJOR (the check of a changed row; a sentence of the records), 10 MINOR |
| 4 | two: the same scopes | 0 MAJOR, 8 MINOR (pins, breaks, records; one for the next batch, below), 6 NIT |

Left for the next batch: the names of the channels in one list are unique (`CommunityRooms.setChannels` has no caller yet).
