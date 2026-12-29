using IXICore;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;
using SPIXI.Meta;

namespace SPIXI
{
    public partial class HomePage
    {
        /** A tap on a notification: the chat opens on the thread of that message; a page that is up already goes to it. */
        private void onNoticeTap(Address address)
        {
            Friend? friend = FriendList.getFriend(address);
            if (friend != null)
            {
                SThreads.want(friend, null);
                if (Utils.getChatPage(friend) is SingleChatPage open) MainThread.BeginInvokeOnMainThread(() => open.openWanted());
            }
            onChat(address, null);
        }
    }
}
