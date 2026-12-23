/* A message that Core could not decrypt — the PURE rule. Core hands the app such a packet with the ciphertext as its payload
 * (only a Temporary sender gets a second try), so the old path stored an EMPTY row under the message id and sent a "received"
 * receipt for it. With the switch on, nothing is stored under the id and the app sends no receipt (a later readable copy of
 * the same id is then no duplicate); a known approved normal 1:1 contact whose packet asks a receipt gets ONE notice row
 * under a fresh id (SystemLineRules.isOpenFailNoticeId), unless the newest row of the chat is that notice already or the packet
 * is one of Core's own (coreOwnId: the nickname of an add leaves before the keys packet, and no message of a person is lost). Nothing
 * for a stranger, a request, a bot or a group path. No MAUI, no Core type: scripts/csh runs it (OpenFailRulesTests.cs);
 * OpenFail.cs is the glue in StreamProcessor.receiveData. */
namespace SPIXI;

public static class OpenFailRules
{
    public enum Sender { Contact, NotApproved, Unknown, Bot, GroupPath }

    /** OldPath: the app's switch runs as before (every other output false). Store / Receipt: a row under the message id, the
     *  app's receipt. Notice: the notice row is written; Notify: it notifies and counts as unread; ReadBookkeeping: it is marked
     *  read when seen (never a msgRead). CoreReceipt: Core already sent its own receipt (the log says so). */
    public readonly record struct Outcome(bool OldPath, bool Store, bool Receipt, bool Notice, bool Notify, bool ReadBookkeeping, bool CoreReceipt);

    /** Core sets StreamMessage.originalData only when decrypt succeeded: an encrypted message without it failed. */
    public static bool decryptFailed(bool encrypted, bool decrypted) => encrypted && !decrypted;

    /** A group path wins over everything, then an unknown sender, then a bot; else a contact or a contact not approved. */
    public static Sender senderOf(bool known, bool bot, bool normalApproved, bool groupPath) => groupPath ? Sender.GroupPath : !known ? Sender.Unknown : bot ? Sender.Bot : normalApproved ? Sender.Contact : Sender.NotApproved;

    /** Core gives its own add and profile packets a fixed ONE-byte id (2 the keys, 5 the nickname, 6 the picture); a message of a
     *  person has 16 bytes. The id stands in the readable header, so it is known without the keys. */
    public static bool coreOwnId(byte[]? id) => id != null && id.Length == 1;

    /** chatType: a type Core leaves to the app (no receipt of its own: chat, chatStream, msgReceived, msgTyping, keys2). For a packet
     *  that was not decrypted it is read from the ciphertext, so it says nothing about the packet; coreOwn does. */
    public static Outcome decide(bool switchOn, bool failed, Sender sender, bool chatType, bool wantsReceipt, bool newestIsNotice, bool coreOwn)
    {
        if (!switchOn || !failed) return new Outcome(true, false, false, false, false, false, false);
        bool notice = sender == Sender.Contact && wantsReceipt && !newestIsNotice && !coreOwn;
        return new Outcome(false, false, false, notice, notice, notice, !chatType && wantsReceipt && (sender == Sender.Contact || sender == Sender.NotApproved));
    }

    /** The notice id: 8, then the eight random bytes. */
    public static byte[] noticeId(byte[] eight) => eight != null && eight.Length == 8 ? [8, .. eight] : throw new System.ArgumentException("eight bytes");

    /** The one line per handled packet: fixed words and 0|1 only (no id, no address, no text). */
    public static string logLine(bool notice, bool coreReceipt) => "[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=" + (notice ? 1 : 0) + " core-receipt=" + (coreReceipt ? 1 : 0);
}
