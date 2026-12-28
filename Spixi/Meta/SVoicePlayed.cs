namespace SPIXI.Meta
{
    /// <summary>
    /// The RECEIVED voice clips that this device played, kept so that the mic badge stays neutral after a reopen (Core's
    /// FriendMessage has no spare field for it). One writer: SingleChatPage, when C# pushes `voiceState … playing` for a
    /// clip that the user tapped and that is a RECEIVED row (the `ixian:voiceplay` path). Read by the row pushes: the
    /// argument `played` of addMe / addThem and of updateMessage (S9FixRules.playedArg makes it: no stored flag = "0").
    /// A clip that leaves the set at the cap reads unplayed again. Wiped with the account (<see cref="clearAll"/>). Per
    /// peer, <see cref="clear"/> has one caller, SPeerLocalStores.forget, which each place that forgets a peer calls
    /// (the list: SAppDeclines).
    /// Kept in the local-only file (localOnly: true; the reason: SPeerRows).
    /// </summary>
    public static class SVoicePlayed
    {
        public const int CAP = 4096;
        private static readonly SPeerRows rows = new SPeerRows("voice_played", nameof(SVoicePlayed), CAP, localOnly: true);

        public static bool has(string? peer, string? msgIdHex) => rows.has(peer, msgIdHex);

        /** Record a played clip; true when it was new. */
        public static bool add(string? peer, string? msgIdHex) => rows.add(peer, msgIdHex);

        public static void clear(string? peer) => rows.clear(peer);

        public static void clearAll() => rows.clearAll();

        /** Tests only. */
        public static void resetCacheForTest() => rows.resetCacheForTest();
    }
}
