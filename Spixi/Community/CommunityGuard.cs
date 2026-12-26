/* The guards of a community room. They ask only for the mark on the friend: no file, no switch, no adapter. For a friend that is
 * not a marked room each question here is false, and with no room on the device the check of a packet ends at its first line.
 * No MAUI. Contract: docs/contract-commb1.md. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI;

static class CommunityGuard
{
    /** The time of the last question for a room: far in the future, so no question is due. */
    private const long NoSearch = long.MaxValue / 2;

    private static readonly object gate = new();
    /** The address and the anchor of each room, and the rooms. Lists that never change: a change publishes a new one, so no
     *  reader takes a lock, and a device without a community pays one comparison. */
    private static volatile byte[][] addresses = Array.Empty<byte[]>();
    private static volatile Friend[] known = Array.Empty<Friend>();

    public static bool isCommunity(Friend? friend) => friend != null && friend.type == FriendType.Group && CommunityRules.hasMark(friend.supportedProtocols);

    /** A room of strangers: a bot room or a community. What is off there because anybody can write is asked with this. */
    public static bool isOpenRoom(Friend friend) => friend.bot || isCommunity(friend);

    /** The anchor: the first user of a room, made from its random id. */
    public static Address anchorOf(byte[] randomId) => GroupChat.DeriveGroupAddress(new Address(CommunityRules.tagAddress()), randomId);

    /** The anchor of a marked room; null when its mark is not whole. */
    public static Address? anchorOf(Friend room) => CommunityRules.readMark(room.supportedProtocols, out _, out byte[] randomId) ? anchorOf(randomId) : null;

    /** The marked rooms of this device. */
    public static IReadOnlyList<Friend> rooms() => known;

    /** After the contacts are loaded and before the network starts: each marked room is guarded again. */
    public static void start()
    {
        Friend[] marked;
        lock (gate)
        {
            lock (FriendList.friends)
            {
                marked = FriendList.friends.Where(isCommunity).ToArray();
            }
            byte[][] own = marked.SelectMany(addressesOf).ToArray();
            (addresses, known) = (own, marked);
        }
        Array.ForEach(marked, quiet);
    }

    /** Before a room gets into the contact list, and again at each start: its two addresses are known to the check, nothing
     *  searches for it on the network, and it has no capabilities. */
    public static void guard(Friend room)
    {
        List<byte[]> own = addressesOf(room);
        lock (gate)
        {
            addresses = addresses.Concat(own.Where(a => !CommunityRules.holds(a, addresses))).ToArray();
            known = known.Where(r => !ReferenceEquals(r, room)).Append(room).ToArray();
        }
        quiet(room);
    }

    private static List<byte[]> addressesOf(Friend room)
    {
        List<byte[]> own = new() { room.walletAddress.addressNoChecksum };
        if (anchorOf(room) is Address anchor)
        {
            own.Add(anchor.addressNoChecksum);
        }
        return own;
    }

    private static void quiet(Friend room)
    {
        room.requestedPresence = NoSearch;
        room.updatedSectorNodes = NoSearch;
        room.streamCapabilities = 0;
    }

    /** Only after the room has left the contact list. */
    public static void forget(Friend room)
    {
        List<byte[]> own = addressesOf(room);
        lock (gate)
        {
            addresses = addresses.Where(a => !own.Exists(a.SequenceEqual)).ToArray();
            known = known.Where(r => !ReferenceEquals(r, room)).ToArray();
        }
    }

    /** Before Core: true = the packet holds the address of a room or of its anchor, as it came or in its content.
     *  It looks at nothing else (no size, no type, no sender) and never throws. */
    public static bool dropsPacket(byte[]? bytes)
    {
        byte[][] own = addresses;
        if (own.Length == 0)
        {
            return false;
        }
        bool drop = CommunityRules.holds(bytes, own);
        try
        {
            drop = drop || CommunityRules.holds(contentOf(bytes!), own);
        }
        catch (Exception)
        {
            // our copy cannot be read
        }
        if (drop)
        {
            Logging.warn("Community: a packet that names a local room was dropped.");
        }
        return drop;
    }

    /** The content of our own copy of the packet; null = nothing was decrypted. */
    private static byte[]? contentOf(byte[] bytes)
    {
        StreamMessage copy = new(bytes);
        if (copy.encryptionType == StreamMessageEncryptionCode.none)
        {
            return null;
        }
        byte[] own = IxianHandler.getWalletStorage().getPrimaryPrivateKey();
        Friend? through = findFriend(copy.recipient);
        Address from = through != null && through.bot ? copy.recipient : copy.sender;
        Friend? keys = IXISocketConnections.GetIncomingConnection(copy.sender);
        if (keys != null && copy.decrypt(own, keys.aesKey, keys.chachaKey))
        {
            return copy.data;
        }
        keys = findFriend(from);
        return copy.decrypt(own, keys?.aesKey, keys?.chachaKey) ? copy.data : null;
    }

    public static Friend? findFriend(Address? address)
    {
        List<Friend> friends = FriendList.friends;
        lock (friends)
        {
            return address == null ? null : friends.Find(f => f.walletAddress.SequenceEqual(address));
        }
    }

    /** Is this object the friend of the contact list? A room that left, or was read again, is not. */
    public static bool isListed(Friend room) => ReferenceEquals(findFriend(room.walletAddress), room);

    /** After Core, before the sender counts as online: true = the message is for a marked room. */
    public static bool dropsMessage(Friend? friend)
    {
        bool drop = isCommunity(friend);
        if (drop)
        {
            Logging.warn("Community: a message for a local room was dropped.");
        }
        return drop;
    }

    /** Money: the payment or the routing address belongs to a group that this app knows, or to an anchor. */
    public static bool paysGroup(ExtendedAddress to) => isGroup(to.PaymentAddress) || isGroup(to.RoutingAddress);

    private static bool isGroup(Address? address) => findFriend(address)?.type == FriendType.Group || isNoPerson(address);

    /** The address of a room or of its anchor is no person: no contact request, no tip. */
    public static bool isNoPerson(Address? address) => address != null && CommunityRules.holds(address.addressNoChecksum, addresses);
}
