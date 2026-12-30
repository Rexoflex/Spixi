using IXICore;
using IXICore.Streaming;

namespace SPIXI;

/** MemberNameRule for a room of Core: the name that its list gives a member, "" = none. */
public static class SMemberName
{
    public static string of(Friend room, Address member) => of(room, room.users?.getUser(member)?.getNick());

    /** `name` = what the list of `room` holds. */
    public static string of(Friend room, string? name) => MemberNameRule.ofRoom(name, room.type == FriendType.Group && !Utils.hidesParticipants(room));
}
