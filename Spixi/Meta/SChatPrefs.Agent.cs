using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;

namespace SPIXI.Meta;

/* The agent chat's two values per contact, on the model of the favourite: a bool under a fixed prefix and the address, stored only
 * when true, a failure logged by TYPE (the key holds the address). They leave with the contact and with the wipe. */
public static partial class SChatPrefs
{
    private const string KEY_AGENT_PREFIX = "agentchat.", KEY_AGENT_ASKED_PREFIX = "agentasked.";

    /** The user chose to see this chat as an agent chat. */
    public static bool isAgentChat(string? address) => readAgent(KEY_AGENT_PREFIX, address);

    /** The user answered the question, or used the switch: it is not asked again. */
    public static bool isAgentAsked(string? address) => readAgent(KEY_AGENT_ASKED_PREFIX, address);

    public static void setAgentAnswer(string? address, bool agentChat) { storeAgent(KEY_AGENT_ASKED_PREFIX, address, true); storeAgent(KEY_AGENT_PREFIX, address, agentChat); }

    public static void forgetAgent(string? address) { storeAgent(KEY_AGENT_ASKED_PREFIX, address, false); storeAgent(KEY_AGENT_PREFIX, address, false); }

    private static bool readAgent(string prefix, string? address)
    {
        try { return !string.IsNullOrEmpty(address) && Preferences.Default.Get(prefix + address, false); }
        catch (Exception e) { Logging.error("SChatPrefs agent get failed: " + e.GetType().Name); return false; }
    }

    private static void storeAgent(string prefix, string? address, bool on)
    {
        if (string.IsNullOrEmpty(address)) return;
        try { if (on) Preferences.Default.Set(prefix + address, true); else Preferences.Default.Remove(prefix + address); }
        catch (Exception e) { Logging.error("SChatPrefs agent set failed: " + e.GetType().Name); }
    }
}
