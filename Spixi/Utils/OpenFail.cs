/* A message that Core could not decrypt — the glue of OpenFailRules for StreamProcessor.receiveData. True = handled: nothing is
 * stored under the message id and the app sends no receipt; a known approved normal 1:1 contact may get the one notice row, but
 * not for a packet with one of Core's own ids (the nickname of an add that comes before the keys: OpenFailRules.coreOwnId)
 * (Node.addMessageWithType, a standard row on channel 0, the native text); one log line of fixed words and 0|1. False = the
 * old path: the switch OFF, a message that was decrypted, or a failure test that threw (a throw after a failed test gives no
 * notice and still true). Never throws. The read of the newest row and the write are not atomic: packets of one contact that
 * arrive at the same moment on two receive threads can write two notices (bounded by the connection count; the chat shell draws one). */
using IXICore;
using IXICore.Streaming;
using System;

namespace SPIXI;

internal static class OpenFail
{
    internal static bool take(ReceiveDataResponse rdr, bool fireLocalNotification, bool alert)
    {
        if (!OpenFailFlags.On) return false;
        try
        {
            if (!OpenFailRules.decryptFailed(rdr.streamMessage.encryptionType != StreamMessageEncryptionCode.none, rdr.streamMessage.originalData != null)) return false;
        }
        catch (Exception) { return false; }
        // the packet is unreadable from here on: a throw below gives no notice, never the old path
        Friend? friend = rdr.friend;
        OpenFailRules.Outcome o = default;
        try
        {
            var sender = OpenFailRules.senderOf(friend != null, friend != null && friend.bot,
                friend != null && friend.type == FriendType.Normal && friend.approved && friend.state == FriendState.Approved, rdr.groupSenderAddress != null);
            bool coreLeaves = rdr.spixiMessage.type is SpixiMessageCode.chat or SpixiMessageCode.chatStream or SpixiMessageCode.msgReceived or SpixiMessageCode.msgTyping or SpixiMessageCode.keys2;
            o = OpenFailRules.decide(true, true, sender, coreLeaves, rdr.streamMessage.requireRcvConfirmation, friend != null && friend.metaData.lastMessage is { } lm && lm.type == FriendMessageType.standard && !lm.localSender && SystemLineRules.isOpenFailNoticeId(lm.id), OpenFailRules.coreOwnId(rdr.streamMessage.id));
        }
        catch (Exception) { o = default; }
        bool written = false;
        if (o.Notice)
        {
            try
            {
                string text = SPIXI.Lang.SpixiLocalization._SL("chat-open-failed") ?? "A message could not be opened.";
                written = SPIXI.Meta.Node.addMessageWithType(OpenFailRules.noticeId(System.Security.Cryptography.RandomNumberGenerator.GetBytes(8)), FriendMessageType.standard, friend!.walletAddress, 0, text, false, null, 0, fireLocalNotification, alert) != null;
            }
            catch (Exception e) { try { IXICore.Meta.Logging.warn("[OPENFAIL] the notice was not written (" + e.GetType().Name + ")"); } catch (Exception) { } }
        }
        try { IXICore.Meta.Logging.info(OpenFailRules.logLine(written, o.CoreReceipt)); } catch (Exception) { }
        return true;
    }
}
