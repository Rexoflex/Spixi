/* The short calls of the app into the community rooms: the start and the stop of the node, the background, low memory, "Delete
 * history". Without a community each of them ends at once, with no wait and no write; the start reads the contact list one time. */
using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI;

static class CommunityApp
{
    /** The stop of the node waits this long for the writes of all communities together. */
    public const int StopWaitMs = 1000;

    /** Node.preStart, after the contacts are loaded and before the network starts. */
    public static void start()
    {
        CommunityGuard.start();
        foreach (Friend room in CommunityGuard.rooms())
        {
            CommunityStore store = CommunityStore.of(room);
            store.post(() =>
            {
                if (!CommunityRooms.finish(room))
                {
                    Logging.warn("Community: a room is not whole, it stays read-only.");
                }
                store.settle(true);
            });
        }
    }

    /** Node.stop, before the storage stops: after it nothing can be written any more. The caller holds the start lock; a job of a
     *  queue never takes it. */
    public static void stop()
    {
        Task[] writes = CommunityGuard.rooms().Select(CommunityStore.of).Select(store => store.last()).ToArray();
        if (writes.Length > 0 && !Task.WaitAll(writes, StopWaitMs))
        {
            Logging.warn("Community: the stop did not wait for a write any longer.");
        }
    }

    /** The app goes to the background: a write on the queue, nobody waits for it. */
    public static void background()
    {
        foreach (Friend room in CommunityGuard.rooms())
        {
            CommunityStore store = CommunityStore.of(room);
            store.post(() => store.writeAll(), true);
        }
    }

    /** Low memory: a room is left out of the common way; its queue frees it after a write, unless its page is open. */
    public static void lowMemory(List<Address> left)
    {
        foreach (Friend room in CommunityGuard.rooms())
        {
            if (!left.Exists(a => a.SequenceEqual(room.walletAddress)))
            {
                CommunityStore store = CommunityStore.of(room);
                store.post(store.free);
            }
            left.Add(room.walletAddress);
        }
    }

    /** "Delete history" of all chats: the loop of Core, and the queued way for each community. */
    public static void deleteEntireHistory(Action<Friend> room)
    {
        if (CommunityGuard.rooms().Count == 0)
        {
            FriendList.deleteEntireHistory();
            return;
        }
        List<Friend> rooms = new();
        lock (FriendList.friends)
        {
            foreach (Friend friend in FriendList.friends)
            {
                if (CommunityGuard.isCommunity(friend))
                {
                    rooms.Add(friend);
                }
                else
                {
                    friend.deleteHistory();
                }
            }
        }
        rooms.ForEach(room);
    }

    /** My new nickname goes to the approved contacts and groups. A community learns it from its service. */
    public static void broadcastNickname()
    {
        if (CommunityGuard.rooms().Count == 0)
        {
            FriendList.broadcastNicknameChange();
            return;
        }
        List<Friend> friends;
        lock (FriendList.friends)
        {
            friends = FriendList.friends.Where(f => f.approved && !CommunityGuard.isCommunity(f)).ToList();
        }
        new Thread(() => friends.ForEach(CoreStreamProcessor.sendNickname)).Start();
    }
}
