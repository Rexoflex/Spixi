// Probe-only stand-ins for what the app's own files name outside the probe's link list:
// SmallFixFlags (Spixi/Utils/SpixiFlags.cs, MAUI Preferences; OpusDecoder.useManagedOnly reads only this switch) and
// IXICore.Streaming.FriendMessageType (Ixian-Core; ReplyQuote, which SDevSeedPlan calls, names it). Same member names as the originals.
namespace SPIXI
{
    internal static class SmallFixFlags
    {
        public static bool OpusManagedOnly => true;
    }
}

namespace IXICore.Streaming
{
    public enum FriendMessageType { standard, requestAdd, requestFunds, sentFunds, fileHeader, voiceCall, voiceCallEnd, appSession, appSessionEnd, kicked, banned, requestAddSent, reaction }
}
