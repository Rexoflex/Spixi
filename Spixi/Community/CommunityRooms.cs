/* Making a community room, finishing it from its mark, and its member list. A room is a local group friend whose first user is the
 * anchor (CommunityGuard.anchorOf). No MAUI. Contract: docs/contract-commb1.md. */
using IXICore;
using IXICore.Meta;
using IXICore.SpixiBot;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI;

static class CommunityRooms
{
    /** The channel of a room that lost its channels, until the service names them again. */
    public const int FirstChannel = 1;
    private const string FirstChannelName = "general";   // text in B2

    /** The room of this community contact; null = none. Two of them come only from a restored backup: the one that has a state
     *  file, otherwise the one with the newest message. */
    public static Friend? of(Address contact) => CommunityGuard.rooms()
        .Where(room => CommunityRules.readMark(room.supportedProtocols, out byte[] c, out _) && c.SequenceEqual(contact.addressNoChecksum) && CommunityGuard.isListed(room))
        .OrderByDescending(CommunityStore.hasState).ThenByDescending(room => room.metaData.lastMessage?.receivedTimestamp ?? 0).FirstOrDefault();

    /** Makes the room, complete before other code can see it. The order is a rule: the mark is in the first bytes that are ever
     *  saved, and the check of the packets knows both addresses before the room is in the contact list. */
    public static Friend make(Address contact, byte[] randomId, string name, IReadOnlyList<BotChannel> channels, int defaultChannel)
    {
        Address anchor = CommunityGuard.anchorOf(randomId);
        Friend room = new(FriendType.Group, FriendState.Approved, GroupChat.DeriveGroupAddress(anchor, randomId), null, name, null, null, 0, true);
        room.setGroupMode();
        room.supportedProtocols = CommunityRules.mark(contact.addressNoChecksum, randomId);
        fill(room, anchor, randomId, channels, defaultChannel);
        if (CommunityGuard.findFriend(room.walletAddress) != null)
        {
            throw new InvalidOperationException("The community room is in the contact list already.");
        }
        CommunityGuard.guard(room);
        FriendList.addFriend(room);
        CommunityGuard.guard(room);   // again: a start of the node can have read the list between the two
        try
        {
            room.save();
        }
        catch (Exception)
        {
            lock (FriendList.friends)
            {
                FriendList.friends.Remove(room);   // nothing of it is on the disk: the next try makes it again
            }
            CommunityGuard.forget(room);
            throw;
        }
        write(room);
        return room;
    }

    /** At each start: a marked room without users, without its data or without its default channel is finished from its mark; it is
     *  never removed. False = the mark is not whole, or the room is not `sound`: it stays read-only. */
    public static bool finish(Friend room)
    {
        if (!CommunityRules.readMark(room.supportedProtocols, out _, out byte[] randomId) || !CommunityGuard.isListed(room))
        {
            return false;
        }
        Address anchor = CommunityGuard.anchorOf(randomId);
        bool data = room.metaData.botInfo != null && room.channels!.hasChannel(room.metaData.botInfo!.defaultChannel);
        if (!data || !firstIs(room, anchor))
        {
            List<BotChannel> known;
            lock (room.channels!.channels)
            {
                known = room.channels!.channels.Values.ToList();
            }
            int? stored = room.metaData.botInfo?.defaultChannel;
            int first = known.Count == 0 ? stored ?? FirstChannel : known.Exists(c => c.index == stored) ? stored!.Value : known.Min(c => c.index);
            fill(room, anchor, randomId, known, first);
            write(room);
        }
        return sound(room);
    }

    /** The first user of the room is its anchor, and the anchor is no contact. Otherwise the room is read-only. */
    public static bool sound(Friend room) => CommunityGuard.anchorOf(room) is Address anchor && firstIs(room, anchor) && CommunityGuard.findFriend(anchor) == null;

    /** The member list as a whole: the anchor first, then the members, with no limit on their number. */
    public static void setMembers(Friend room, IEnumerable<BotContact> members)
    {
        if (CommunityGuard.anchorOf(room) is Address anchor && CommunityGuard.isListed(room))
        {
            putMembers(room, anchor, members.ToList());
            room.users!.writeContactsToFile();
        }
    }

    /** The channels as the service names them: only the differences, never an empty list: first the new channels and the default,
     *  then the channels that go, with what the store knows of them. Never on the UI thread. */
    public static void setChannels(Friend room, IReadOnlyList<BotChannel> channels, int defaultChannel)
    {
        if (!channels.Any(c => c.index == defaultChannel))
        {
            throw new ArgumentException("The default channel is not in the list.");
        }
        if (!CommunityGuard.isListed(room))
        {
            return;
        }
        CommunityStore.of(room).writeAll();   // a new channel can take the name, and the place, of one that goes
        List<BotChannel> gone;
        lock (room.channels!.channels)
        {
            gone = room.channels!.channels.Values.Where(c => !channels.Any(n => n.index == c.index)).ToList();
            foreach (BotChannel channel in channels)
            {
                if (!room.channels!.channels.TryGetValue(channel.channelName, out BotChannel? now) || now.index != channel.index)
                {
                    room.channels!.setChannel(channel.channelName, channel);   // a new name of the same number takes the old name out
                }
            }
            room.metaData.botInfo!.defaultChannel = defaultChannel;
        }
        room.saveMetaData();
        if (gone.Count > 0)
        {
            CommunityStore.of(room).dropChannels(gone.Select(c => c.index).ToList(), () => remove(room, gone));
        }
    }

    private static void remove(Friend room, List<BotChannel> gone)
    {
        lock (room.channels!.channels)
        {
            foreach (BotChannel channel in gone)
            {
                if (room.channels!.channels.TryGetValue(channel.channelName, out BotChannel? now) && now.index == channel.index)
                {
                    room.channels!.setChannel(channel.channelName, null!);
                }
            }
        }
    }

    /** The users of a chat as a page may show them: without the anchor of a room. For every other chat the list itself. */
    public static IEnumerable<KeyValuePair<Address, BotContact>> shown(Friend chat)
    {
        if (!CommunityGuard.isCommunity(chat))
        {
            return chat.users!.contacts;
        }
        lock (chat.users!.contacts)
        {
            return chat.users!.contacts.Where(u => !CommunityGuard.isNoPerson(u.Key)).ToList();
        }
    }

    public static int shownCount(Friend chat) => chat.users!.contacts.Count - (CommunityGuard.isCommunity(chat) && sound(chat) ? 1 : 0);

    /** "Add contact" from a chat: in a room only a person whom it shows, a member or the sender of a row. */
    public static bool mayAdd(Friend chat, string address)
    {
        if (!CommunityGuard.isCommunity(chat))
        {
            return true;
        }
        try
        {
            Address person = new(address);
            return !CommunityGuard.isNoPerson(person) && (chat.users!.hasUser(person) || CommunityStore.of(chat).hasSender(person));
        }
        catch (Exception)
        {
            return false;
        }
    }

    private static bool firstIs(Friend room, Address anchor)
    {
        lock (room.users!.contacts)
        {
            return room.users!.contacts.Count > 0 && room.users!.getOwner().SequenceEqual(anchor);
        }
    }

    /** In memory only: no write before the folder of the friend exists. */
    private static void fill(Friend room, Address anchor, byte[] randomId, IReadOnlyList<BotChannel> channels, int defaultChannel)
    {
        List<BotContact> members;
        lock (room.users!.contacts)
        {
            members = room.users!.contacts.Values.ToList();
        }
        putMembers(room, anchor, members);
        lock (room.channels!.channels)
        {
            foreach (BotChannel channel in channels)
            {
                room.channels!.channels[channel.channelName] = channel;
            }
            if (!room.channels!.channels.Values.Any(c => c.index == defaultChannel))
            {
                room.channels!.channels[FirstChannelName] = new BotChannel(defaultChannel, FirstChannelName);
            }
        }
        // the notices of the room are on, or it would never show an unread count; the addresses of the members are not hidden
        room.metaData.botInfo = new BotInfo(0, randomId, false, "", 0, 0, false, 0, defaultChannel, room.metaData.botInfo?.sendNotification ?? true, room.users!.count());
    }

    private static void putMembers(Friend room, Address anchor, List<BotContact> members)
    {
        List<(Address address, BotContact member)> all = members.Select(m => (new Address(m.publicKey!), m)).ToList();   // a wrong one throws here
        lock (room.users!.contacts)
        {
            room.users!.contacts.Clear();
            room.users!.contacts.Add(anchor, new BotContact(null, anchor.addressNoChecksum, 0, false));
            foreach ((Address address, BotContact member) in all)
            {
                if (!address.SequenceEqual(anchor))
                {
                    room.users!.contacts[address] = member;
                }
            }
        }
    }

    private static void write(Friend room)
    {
        room.users!.writeContactsToFile();
        room.channels!.writeChannelsToFile();
        room.saveMetaData();
    }
}
