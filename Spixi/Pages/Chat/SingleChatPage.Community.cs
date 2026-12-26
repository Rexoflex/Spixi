/* The chat page of a community room: how its messages load. Every other chat ends at the first question. */
using Microsoft.Maui.ApplicationModel;

namespace SPIXI
{
    public partial class SingleChatPage
    {
        /** The first step of loadMessages, so that no caller can miss it: the load of a room runs
         *  inside its gate, with everything written before it. On the UI thread the load goes to the queue of the room
         *  and this call returns at once; another thread runs it here. True = done or handed over; false = load now, as always. */
        private bool loadsInTheGate()
        {
            if (friend == null || !CommunityGuard.isCommunity(friend) || CommunityStore.of(friend).held)
            {
                return false;
            }
            CommunityStore store = CommunityStore.of(friend);
            if (!MainThread.IsMainThread)
            {
                store.run(loadMessages);
                return true;
            }
            store.post(() =>
            {
                if (!isDisposed)
                {
                    store.run(loadMessages);
                }
            });
            return true;
        }

        /** The count of one read of loadMessages: 100 = the list in memory, for a room whose last write failed. */
        private int roomWindow(int window) => CommunityGuard.isCommunity(friend) && CommunityStore.of(friend).keepsList ? 100 : window;
    }
}
