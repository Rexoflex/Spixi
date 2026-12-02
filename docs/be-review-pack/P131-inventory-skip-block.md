# P131 · AN ANNOUNCED BLOCK ABOVE THE NETWORK HEIGHT IS NOT PUT INTO THE INVENTORY CACHE (batch memlean, lever L5)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| LOW-MEDIUM (it changes how one network message is handled: the order of one check and the add; Core unchanged) | none | none | `MemoryFlags.InvSkipBlock` (`flagInvSkipBlock`, absent = ON; a stored 0 acts only in dev mode); OFF = the old order (only the type test and the switch read run more) | 6 min |

**Look here first:** `Spixi/Network/NetworkProtocol.cs` `handleInventory2` (`:663`), the new `if` right before
`InventoryCache.Instance.add(item, endpoint, false)` (`:716`): for a block item with the switch ON,
`InvSkipRules.skipBeforeAdd` (`Spixi/Utils/InvSkipRules.cs`, pure, run by csh `InvSkipTests`) is the same two tests as the
branch after the add (`blockNum > last accepted height` and `blockNum > CoreProtocolMessage.determineHighestNetworkBlockNum()`)
→ `continue` without the add. The old branch after the add stays as it is.

**Why (mechanism, read in the code):** before, such an item was added (Core `Inventory/InventoryCache.cs` `add`: a new
`PendingInventoryItem`, processed = false, lastRequested = 0, the announcing `RemoteEndpoint` in its endpoint list) and then
skipped. Three things clear a pending item: TIV marks it processed when a header with that checksum arrives
(`Transaction/TransactionInclusion.cs:942-945`, for a header at or below the last height + 1, before the header is
verified; TIV also polls headers itself about every 30 s); a re-announce at or below the last accepted height marks it
processed (`NetworkProtocol.cs`, the branch after the add); `processInventoryItem` marks it processed when the stored
number is at or below the fresh last height, or on an exception (`InventoryCache.cs:253-263`). A re-announce in range is
handed to `requestNextBlock`: a header request goes out only when the stored number is the last height + 1
(`InventoryCacheClient.cs:52-56`), else "future block" (nothing sent; the item is marked requested) — the same before and
after; it then stays pending until its header comes. `processCache()` (the retry / expiry
pass, `InventoryCache.cs:267`) has NO caller in Core or Spixi, and pending items have no cap (`maxItems` bounds only the
processed queue). So an announced block whose header never arrives with that checksum (a fork tip, a wrong or made-up
announce) stays pending for the process life and keeps its endpoint (a closed connection's 64 KB read buffer and
channels) alive; a block the app accepts stays only until its header arrives (seconds). The memory research (cause K2,
lever L5) named it. **Expected gain:** none measurable in honest operation (the item was short-lived). The change keeps out
only the announces ABOVE the network height; an announce in range that never becomes a header is still added, handed to
the request path once (a header request only when its number is the last height + 1) and stays pending with its
endpoint, as before (#46 r2 N2-1, r3 R3-2). The tours of the walk measure the three levers together.

## What changes on the network (the builder's case proofs; read by a Claude Fable 5.2 reader)
| Case | Before | After |
|---|---|---|
| first announce above the network height, later an announce in range | the pending item is re-evaluated and requested | a new item is added at the in-range announce and requested — the same request bytes (`requestBlockHeaders` builds them from TIV's last header) |
| A · the peer of that request | any connected endpoint that announced the hash | any connected endpoint that announced it IN RANGE (a subset; `requestNextBlock` adds its own endpoint) |
| B · one checksum announced at two heights (a lying or broken peer first) | the first item's height is kept: "future block", never requested | the in-range announce is requested |
| C · the in-range announcer disconnects before the request | the earlier announcer may get it | nothing is sent; the item stays pending (as before when no endpoint is left) |
| an item already requested; a hash already processed; a block at or below the accepted height | — | unchanged (nothing is sent in either) |
| D · the network height is read once per message (the top of the handler) and up to twice per block item above the last accepted height (the new check, the old branch); the new read also runs for an item already requested or processed (cost only) | — | F: a drop between the two reads can still leave one item pending, as before |
| E · the mirror of B: an honest announce above the height first, then a wrong in-range height for the same hash | the honest item was kept | the wrong in-range item is stored; its header still comes by TIV's poll (the old code had the same weakness for the first announcer overall) |
| G · an out-of-range re-announce of an item already requested | its endpoint was added to the item's set | not added (the set is read once per item; no effect) |

`determineHighestNetworkBlockNum` only reads (connection heights, the last header, the clock); with the switch ON it runs
only for a block item above the last accepted height (the order of the base's two tests). With 3 relay connections the network height is
the median, so the skip happens about once per block (the first announcer); A then applies about once per block too. Log:
none. ⚠ C# UNCOMPILED: `NetworkProtocol.cs` (CI's Windows compile sees it).
