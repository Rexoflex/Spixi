/* ONE ROW OR THE WHOLE LIST: what the home page gets after a change of a chat.
 *
 * One row = HomePage.updateChat (one addChat push). The whole list = UIHelpers.shouldRefreshContacts: the next tick of the home page sends the
 * chats, the requests and the directory of contacts for everybody.
 *
 * What HomePage.loadChats does beside the rows has its place in the one row or needs none: the avatar, the kind and the mention go with the
 * row; the page counts the sum of the unread messages at each change of a row; healOutgoingRequestUnread is for a request of ours, which
 * always asks for the whole list; the warm starts ride on the lists that the start, a resume and the end of a chat ask for.
 *
 * PURE: the Core enum and booleans in, one answer out; no MAUI, no Friend. Executed by scripts/csh/ChatRowRuleTests.cs.
 */
using IXICore.Streaming;

namespace SPIXI
{
    public static class ChatRowRule
    {
        /** After the push of one row: is the change on the page, with nothing else to send? `homeOnTop` = the home page is the top of the
         *  navigation stack, and a chat in an overlay leaves it there. `taken` = it had a row for this chat and sent it. In the background the
         *  system can drop what goes to a page, so there the list is sent again at the return. A start or an end of "typing…" in a chat without a
         *  row changes nothing. */
        public static bool isDone(bool homeOnTop, bool taken, bool typingEdge, bool inForeground)
        {
            return homeOnTop && inForeground && (taken || typingEdge);
        }

        /** A message was stored: does it change more than the row of its chat? A contact request, its answer and a chat that is not approved yet
         *  move between the requests and the chats, and the directory shows the relation. A system line (UnreadRule.isSystemLineId) tells that a
         *  contact or a group is new. */
        public static bool changesDirectory(FriendMessageType type, bool isSystemLine, bool approved)
        {
            return isSystemLine || !approved || type == FriendMessageType.requestAdd || type == FriendMessageType.requestAddSent;
        }
    }
}
