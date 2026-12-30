namespace SPIXI.Meta
{
    /// <summary>
    /// The mini-app invite rows that were DECLINED, kept on this device so that a card stays "Declined" after a reload.
    /// Two writers: the invitee's Decline (SingleChatPage `ixian:appDecline:<msgIdHex>`, its incoming row) and the
    /// inviter's "declined by the peer" (StreamProcessor.handleAppRequestReject, its own newest outgoing row of that
    /// session). Read by SingleChatPage's addAppRequest push (app_state "Declined").
    /// Keyed by the ROW (message id), not the session: Spixi's session id is the hash of the app id
    /// (MiniAppPage.sessionIdFor), so a later invite to the same app is a new row and starts undeclined. Wiped with the
    /// account (<see cref="clearAll"/>). Per peer, <see cref="clear"/> is called by each place of the app that forgets a peer, one
    /// line before SPeerLocalStores.forget (or SentSweepOnForget.forget): a contact removed, a history deleted, a room
    /// left, a request declined or undone, a contact added again.
    /// Kept in the local-only file (localOnly: true; the reason: SPeerRows): on a new device an old declined invite can show its
    /// buttons again.
    /// </summary>
    public static class SAppDeclines
    {
        public const int CAP = 256;
        private static readonly SPeerRows rows = new SPeerRows("app_declines", nameof(SAppDeclines), CAP, localOnly: true);

        public static bool has(string? peer, string? msgIdHex) => rows.has(peer, msgIdHex);

        /** Record a declined row; true when it was new. */
        public static bool add(string? peer, string? msgIdHex) => rows.add(peer, msgIdHex);

        public static void clear(string? peer) => rows.clear(peer);

        public static void clearAll() => rows.clearAll();

        /** Tests only. */
        public static void resetCacheForTest() => rows.resetCacheForTest();
    }
}
