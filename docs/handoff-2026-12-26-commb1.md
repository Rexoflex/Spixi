# Handoff — commb1, 2026-12-26 (the ground of the community rooms)

## 0 · State
- `work/commb1` from `redesign/frontend` @ `7fca0591`. DECISIONS #3011–#3018 · L453–L454 · P166. No switch: no code path makes a room yet.
- **The branch stays apart.** It is not merged and no tester gets a build before the owner says so. The pull request is a DRAFT with "Do not merge" in its title.
- Numbers: `smoke test CLEAN — 8479 pass` (8467 + 12) · CSH `pass=1361 fail=0` (1351 + 10) · app C# code lines 67,239 (+1,266) · switches 68 · `size-check` PASS · `gate-diff` MISSING 0. Review: `docs/review-brief-commb1.md` § 3.
- **C# UNCOMPILED by the app's project:** `SingleChatPage.xaml.cs`, `SingleChatPage.Community.cs`, `ContactDetails.xaml.cs`, `ContactNewPage.xaml.cs`, `HomePage.xaml.cs`, `SettingsPage.xaml.cs`, `SpixiContentPage.cs`, `Node.cs`, `App.xaml.cs`, `MauiProgram.cs`, `SContacts.cs`, `SPayments.cs`, `StreamProcessor.cs`, `NetworkProtocol.cs`. A compiler run without the UI library finds no new error in them.

## 1 · What is in
| Part | Files | Row |
|---|---|---|
| The mark, the guards | `Spixi/Community/CommunityGuard.cs`, `CommunityRules.cs`, `CommunityRooms.cs`, hooks in `StreamProcessor`, `NetworkProtocol` | #3012 |
| Read-only, money | hooks in the pages, `SPayments.cs`, `SContacts.cs` | #3013, #3014 |
| The rows of a room | `CommunityStore.cs`, `CommunityState.cs`, `CommunityQueue.cs`, `CommunityApp.cs`, `SingleChatPage.Community.cs`, hooks in `Node`, `App`, `MauiProgram` | #3015 |
| Tests | `scripts/csh/CommunityTests.cs`, `scripts/pins-commb1/` | #3017 |

## 2 · For the next community batch
- **Owed by the page part:** a read-only room locks the composer, and a refused reaction, delete or join gets its answer.
- **One way to make a room:** `CommunityRooms.make`. One way for a row: `CommunityStore.of(room).insert`; for an old row `change`; for a channel that begins again `reset`. The rows of a room go only through `CommunityStore`.
- `change` finds a row by its number, also my own row that got its number late; a number that is in no row reads the channel to its start, so do not ask for one that is newer than everything stored.
- The removal of a room belongs into a `keep` job of its queue; today `SContacts.leaveGroup` runs where it is called.
- Work goes through `store.post(job)`: it runs on the queue of the contact and holds the gate. End each job with `settle()`. `stateDue()` says when `saveState(text)` is due; false = keep the old state. An exception of `change` or `saveState` = the event is not stored: end the client as failed, do not go on with the next event. `present` = the state text that the last finished job kept, never a new export.
- `store.present` gives the state of the running client for "delete history". `Node.noticeMessage` is the notice part for a live row.
- Never take the gate on the UI thread, and never wait for the queue while you hold the lock of the member list.
- A new hook in an old file: add its exact text to `scripts/pins-commb1/undo.mjs`, its place and its count to `a-ground.mjs`.
- The names of the channels in one list for `CommunityRooms.setChannels` are unique.
- The fixed texts "This chat starts here" and "general" wait for the language files.

## 3 · Open
- Removing a contact who is also a member of a community: not built; the choice is with the owner.
- The line of an empty room is also written at a resume.

## 4 · Not checked
A device · the time of the packet check on a phone · an iPhone in the background · the first compile of the page files.

## 5 · Owed
The owner opens the DRAFT pull request (its CI is the first compile). The walk `docs/walk-commb1.md`: NOT YET.
