// One row of the chats list, or the whole list (Spixi/Utils/ChatRowRule.cs). The callers (UIHelpers.rowLive, Node.addMessageWithType) need MAUI and
// compile nowhere here: scripts/pins-onerow1/b-cs.mjs reads that they ask these methods. Deliberate breaks: scripts/pins-onerow1/breaks.mjs.
using IXICore.Streaming;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using System;
using System.Linq;

[TestClass]
public class ChatRowRuleTests
{
    [TestMethod]
    public void a_row_that_the_home_page_took_is_the_whole_change()
    {
        Assert.IsTrue(ChatRowRule.isDone(true, true, false, true), "home on top, the row taken, the app in front");
        Assert.IsTrue(ChatRowRule.isDone(true, true, true, true), "the same for a typing edge");
    }

    [TestMethod]
    public void all_sixteen_cases_ask_for_the_list_unless_the_row_arrived()
    {
        bool[] both = { false, true };
        foreach (bool top in both) foreach (bool taken in both) foreach (bool typing in both) foreach (bool front in both)
        {
            bool expected = top && front && (taken || typing);
            Assert.AreEqual(expected, ChatRowRule.isDone(top, taken, typing, front), $"top={top} taken={taken} typing={typing} front={front}");
        }
    }

    [TestMethod]
    public void in_the_background_the_list_is_sent_again()
    {
        Assert.IsTrue(!ChatRowRule.isDone(true, true, false, false), "a message");
        Assert.IsTrue(!ChatRowRule.isDone(true, true, true, false), "a typing edge");
    }

    [TestMethod]
    public void a_chat_without_a_row_asks_for_the_list_but_not_for_typing()
    {
        Assert.IsTrue(!ChatRowRule.isDone(true, false, false, true), "a message with no row: a request card, or no last message");
        Assert.IsTrue(ChatRowRule.isDone(true, false, true, true), "typing there changes nothing");
    }

    [TestMethod]
    public void a_message_of_an_approved_chat_changes_one_row()
    {
        foreach (FriendMessageType type in Enum.GetValues(typeof(FriendMessageType)).Cast<FriendMessageType>())
        {
            bool request = type == FriendMessageType.requestAdd || type == FriendMessageType.requestAddSent;
            Assert.AreEqual(request, ChatRowRule.changesDirectory(type, false, true), type.ToString());
        }
    }

    [TestMethod]
    public void a_system_line_and_a_chat_that_is_not_approved_change_the_directory()
    {
        foreach (byte id in new byte[] { 1, 4, 5, UnreadRule.AddedToGroupLineId })
            Assert.IsTrue(ChatRowRule.changesDirectory(FriendMessageType.standard, UnreadRule.isSystemLineId(new[] { id }), true), "the line " + id);
        Assert.IsTrue(!ChatRowRule.changesDirectory(FriendMessageType.standard, UnreadRule.isSystemLineId(new byte[16]), true), "a common id");
        Assert.IsTrue(ChatRowRule.changesDirectory(FriendMessageType.standard, false, false), "a message of a contact that is not approved leaves the requests");
    }
}
