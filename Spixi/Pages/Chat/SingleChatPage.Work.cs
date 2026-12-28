using IXICore;
using IXICore.Meta;
using SPIXI.Meta;

namespace SPIXI;

/* "Working" and Stop of an agent chat on its page (SAgentWork.cs has the state). The page shows the state of the thread that is on it. */
public partial class SingleChatPage
{
    private string workPushed = "0";   // the last setAgentWork of this document; "0" = no state

    /** setAgentWork, on a change only: a chat that is no agent chat gets none. Any thread. */
    internal void pushWork()
    {
        lock (seenGate)
        {
            string[] now = SAgentWork.stateOf(friend, selectedChannel);
            if (AgentChatRules.changed(ref workPushed, string.Join("\n", now))) Utils.sendUiCommand(this, "setAgentWork", now);
        }
    }

    /** Stop, for the thread on the page only. */
    private bool onWorkVerb(string url)
    {
        if (AgentWire.stopVerb(url) is not int n) return false;
        if (n != selectedChannel) Logging.warn("ixian:agentstop refused");
        else SAgentWork.stop(friend, n, SThreads.snapshot(friend, n).FindLast(m => !rendersNothing(m)) is { id: not null } last ? Crypto.hashToString(last.id) : "");
        return true;
    }
}
