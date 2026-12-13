# P146 · THE CHAT MEDIA STORE CHECKS THE LINK AGAIN AFTER ITS LISTING AND BEFORE EACH WRITE, MOVE OR DELETE, AND NEVER OPENS A FILE THAT IS NOT A REGULAR FILE (batch fixb7, item 1; no switch)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW — files at rest in the app's own cache folder (the thumbnail and voice-peaks store). The change only REFUSES more: a put, a move, a stray or prune delete, a source scan, a kind wipe or a tree delete that finds a link (a reparse point) in its path after its listing does nothing through it; a file shorter than the store header is not opened. On every input with no link and no non-regular file the behaviour is the base's (the differential test) | none | none | none: a hole-closing fix (#1321) | 6 min |

**Look here first:** `Spixi/Utils/ChatMediaStoreRules.cs` — `put` (the looks before the temp write, before `File.Move`
and before a failed put's temp removal), `survey` and `prune` (a look before each delete and each empty-folder removal),
`scanSource`, `wipeKind`, `deleteTree` (before each entry and before its last folder removal; `linkUp(dir, root)` walks
up to the store root for every caller, never above it), the sweeps and `wipe` (a look per entry before each rename, link
removal or delete), `readInto` (no open below the header length; nothing read from a handle that cannot seek). The
header rules 2 and 4 say the same.

**DECISIONS:** #2461 (this item) · #2242 (the finding: I-1, I-2, I-3 built here; I-4, I-5 recorded, not built) · ruling 2169 (3)
(Damir 2026-12-02: built before the handover; quoted in the session prompt, not in the repo) · #1321 (no switch for a
hole-closing fix) · #1972 (3) (the one risky thing of the batch).

## Why
The store's link checks were made at the time of the check (#2242, inherited from `photo1a`, ours by the handover gate): a
folder that another process turned into a link after the check got the temp write, the move and deletes through the link;
a FIFO under a store name blocked the read's open (`isLink` sees reparse points only). Every case needs a process that
writes in the app's own cache folder (on Android: the app's own user id).

## What changes
- `put`: the link check of the entry's path runs again after the count / sweep / prune and right before the temp write,
  and again right before the move; a refusal returns false, makes the count unknown (`fileCount = -1`) and leaves the temp
  file where it was written (never deleted through the link, never read). A failed put removes its temp only after a look.
- `survey` (the stray delete of a count) and `prune`: each delete (and the prune's empty-folder removal) first looks; a
  folder that became a link keeps its file, and the count becomes unknown, so the next put counts again.
- The sweeps and `wipe`: one look per listed entry (the root, and the account folder in the chat part) before each rename
  into the trash, link removal or delete; a parent that became a link stops that loop.
- `scanSource`, `wipeKind`, `deleteTree`: the same look under the lock before each delete; `wipeKind` and `deleteTree`
  check the chain up to the root (`linkUp(dir, root)`), never above it; `deleteTree` also before its last folder removal.
- `readInto` (used by `get` and the header scan): a path whose length is below the header length is not opened (a FIFO, a
  socket or a device reports length 0 on .NET 10, and only the open waits); after an open, a handle that cannot seek is
  not read. `get` then follows its existing discard rule (a miss; the entry is removed without an open); the header scan
  skips it and deletes nothing.

## Known limits (recorded, not fixed)
- A link or a FIFO that appears between the LAST check and the act itself is still possible: .NET has no open relative to an
  already-open folder and no non-blocking open. The header says so.
- The `CanSeek` check is reached only through that race; no test covers it.
- I-4 (the header is not keyed) and I-5 (`storeRootOf` checks only the leaf) of #2242: recorded, unchanged.

## Tests
- `scripts/csh/StoreRecheckTests.cs`: 19 harness tests (8 of them after review round 1: the prune's empty-folder removal,
  the last folder removal of a tree delete, both sweeps, the wipe, the failed put's temp, `wipeKind` with the account folder
  swapped, deletes under a root reached through a link ABOVE it); the first 11: — a chat folder and an account folder that become links while the
  count lists (no write), after the temp write (no move), a prune and a stray delete after the listing, `scanSource`,
  `wipeKind`, `deleteTree` (also while a subfolder is listed), a FIFO under a store name (`get` and the count / prune / scan
  paths finish inside 5 s). Each link test compares the link target's tree (names, lengths, SHA-256) before and after.
- `scripts/pins-fixb7/breaks-a.mjs`: 22 deliberate breaks (each removes or weakens one look), each red for exactly its tests.
- The differential test of `s1leanmedia` (not in the repo): 0 differences in 78,136 operations (600 seeds) of the driver
  with no link rule after review round 1; the original driver's differences (4 in 500 seeds) are all its `linkChild` rule
  followed by a put into that chat (the I-1 case this item changes on purpose).
- `scripts/csh/ChatMediaStoreTests.cs`: unchanged, green.

## Your read
One question: is a refusal (no write, count unknown) the right answer when the path turns into a link mid-operation, rather
than a retry? We chose the refusal: the caller shows what it made and the next put tries again.
