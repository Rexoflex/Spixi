namespace SPIXI.Meta
{
    /// <summary>
    /// The mini-app invite rows that THIS DEVICE JOINED, kept so that the card reads "Joined" (one "Open again" button on
    /// `ixian:joinApp`) after the app page closed and after a restart. One writer: SingleChatPage.onJoinApp marks the
    /// NEWEST incoming invite row of that app (S9FixRules.marksJoin says which row). Read by the addAppRequest push
    /// (S9FixRules.appState gives the word of the card: Declined > Minimized > Joined > invite). Wiped with the account
    /// (<see cref="clearAll"/>). Per peer, <see cref="clear"/> has one caller, SPeerLocalStores.forget, which each place
    /// that forgets a peer calls (the list: SAppDeclines).
    /// Kept in the local-only file (localOnly: true; the reason: SPeerRows).
    /// </summary>
    public static class SAppJoins
    {
        public const int CAP = 256;
        private static readonly SPeerRows rows = new SPeerRows("app_joins", nameof(SAppJoins), CAP, localOnly: true);

        public static bool has(string? peer, string? msgIdHex) => rows.has(peer, msgIdHex);

        /** Record a joined row; true when it was new. */
        public static bool add(string? peer, string? msgIdHex) => rows.add(peer, msgIdHex);

        public static void clear(string? peer) => rows.clear(peer);

        public static void clearAll() => rows.clearAll();

        /** Tests only. */
        public static void resetCacheForTest() => rows.resetCacheForTest();
    }
}
