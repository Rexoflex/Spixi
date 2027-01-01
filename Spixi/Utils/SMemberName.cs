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
    public static string ofContact(Address member) => MemberNameRule.shown(FriendList.getFriend(member)?.nickname);

    /** The name that the list of `room` gives, else the one that this device has for him as a contact, "" = neither. */
    public static string orContact(Friend room, Address member) => of(room, member) is { Length: > 0 } name ? name : ofContact(member);
}
