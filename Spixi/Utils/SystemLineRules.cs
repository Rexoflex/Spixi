/* ★ #46 r1 (A-MINOR-2 / B-MINOR-2, S8 #1231) — PEERS CANNOT WRITE A SYSTEM LINE.
 *
 * Spixi's own lines (the "connected" line {1}, the {4}/{5} carriers, the "added you to this group" line {7} —
 * UnreadRule.isSystemLineId) are rows with a ONE-byte id; the notice "A message could not be opened." (OpenFail.cs) is a
 * row with a NINE-byte id that starts with 8. Core stores an incoming chat under the wire id unchecked
 * (StreamProcessor `case SpixiMessageCode.chat` → Node.addMessageWithType(message.id, …)), so a modified client could
 * send a chat with such an id and the chat shell would draw it as a system chip — no unread, no notification, no reply.
 * A real Spixi message id is never one or nine bytes (Core's StreamMessage ids are GUID-sized; a chatStream's MessageId
 * is the sender's StreamMessage id). So StreamProcessor DROPS an incoming chat, or a chatStream at ANY sequence (★ S8 #46
 * r2 M1: a bot room's replace with sequence ≥ 1 is stored as a NEW row), whose id is reserved, before
 * Node.addMessageWithType — and with that the shell may match the line by its id ALONE.
 * PURE: scripts/csh executes it (S8RulesTests.cs, OpenFailRulesTests.cs). */
namespace SPIXI
{
    public static class SystemLineRules
    {
        /** A one-byte message id, or the notice shape, is reserved for this device's own lines. */
        public static bool isReservedId(byte[]? id)
        {
            return (id != null && id.Length == 1) || isOpenFailNoticeId(id);
        }

        /** The id of the notice row of a message that could not be opened: nine bytes, the first one 8. */
        public static bool isOpenFailNoticeId(byte[]? id) => id != null && id.Length == 9 && id[0] == 8;
    }
}
