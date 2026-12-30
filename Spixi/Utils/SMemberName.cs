using IXICore;
using IXICore.Streaming;

namespace SPIXI;

/** MemberNameRule over the lists of Core: the name that a room gives a member, "" = none. */
public static class SMemberName
{
    public static string of(Friend room, Address member) => of(room, room.users?.getUser(member)?.getNick());

    /** `name` = what the list of `room` holds. */
    public static string of(Friend room, string? name) => MemberNameRule.ofRoom(name, room.type == FriendType.Group);

    /** The name of one of the own contacts, "" = no contact, or no name of him yet. */
    public static string ofContact(Address member) => MemberNameRule.orNone(FriendList.getFriend(member)?.nickname);
}
