/* The inventory skip rule (MemoryFlags.InvSkipBlock): an announced block that handleInventory2 would put into Core's
 * InventoryCache and then leave pending without a request (above the last accepted height AND above the network height)
 * is not put into the cache. Such a pending item holds the announcing RemoteEndpoint until it is marked processed: by a
 * header with its checksum, by a re-announce at or below the last accepted height, or when Core's processInventoryItem
 * finds it at or below the last height. A re-announce above the last accepted height and at or below the network height is
 * added and handed to the request path (a header request only for the last height + 1), and then stays pending until its
 * header arrives.
 * Pure: no MAUI type, no Core type. scripts/csh executes it (InvSkipTests.cs); NetworkProtocol.handleInventory2 calls it
 * only for a block item with the switch ON (those two gates are in the caller). */
namespace SPIXI;

internal static class InvSkipRules
{
    /** True = do not add the item: its number is above the last accepted height and above the network height — the two
     *  tests of the branch after the add, in its order: the network height is read only for a block above the last
     *  accepted height. */
    internal static bool skipBeforeAdd(ulong blockNum, ulong lastAccepted, System.Func<ulong> netBlockNum)
        => blockNum > lastAccepted && blockNum > netBlockNum();
}
