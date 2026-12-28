/* "Working" and Stop in an agent chat — the PURE half: what an agent may say, the state of one thread, the two words of the app.
 * Every packet comes from outside, so it is measured before it is parsed, each field has one type, and the only text in it is a short label. No MAUI, no Core type: scripts/csh runs it (AgentWorkTests.cs). SAgentWork.cs is the app half. */
using System;
using System.Buffers.Binary;
using System.Text.Json;

namespace SPIXI;

/** One thing that an agent said: Working (with its label), Idle or Stopped, in the thread `t`. */
public sealed record AgentWord(string what, int t, string label, string id);

/** The packets of the protocol `spixi.agent.1`: Core's AppDataMessage, with the hash of that word in the place of the session and one JSON object as data. */
public static class AgentWire
{
    public const int MaxPacket = 2048, MaxDepth = 4, MaxLabel = 24, MaxId = 64;
    public const string Working = "working", Idle = "idle", Stopped = "stopped", VerbPrefix = "ixian:agentstop:";

    public static bool isFor(byte[]? raw, byte[] protocol) =>
        raw != null && raw.Length > protocol.Length && raw[0] == protocol.Length && raw.AsSpan(1, protocol.Length).SequenceEqual(protocol);

    /** null = refused: too large, not this form, a field of another type or value, a type that this app does not know. An unknown field is ignored. */
    public static AgentWord? read(byte[] raw, int protocolLength)
    {
        if (raw.Length > MaxPacket) return null;
        try
        {
            ReadOnlyMemory<byte> rest = raw.AsMemory(1 + protocolLength);
            using JsonDocument doc = JsonDocument.Parse(rest.Slice(4, BinaryPrimitives.ReadInt32LittleEndian(rest.Span)), new JsonDocumentOptions { MaxDepth = MaxDepth });
            JsonElement e = doc.RootElement;
            string text(string field, bool must) => e.TryGetProperty(field, out JsonElement f) || must ? f.GetString() ?? throw new FormatException() : "";
            int t = e.GetProperty("t").GetInt32();
            string type = text("type", true), id = text("id", false), label = text("label", false),
                what = type == "status" ? text("state", true) : type == Stopped ? Stopped : "";
            if (e.GetProperty("v").GetInt32() != 1 || t < 0 || id.Length > MaxId || !(type == Stopped || what is Working or Idle)) return null;
            return new AgentWord(what, t, what == Working ? labelOf(label) : "", id);
        }
        catch (Exception) { return null; }
    }

    /** One line of plain text; a label that only says "working" is none, because the app says that word itself. */
    public static string labelOf(string words) => words.Equals(Working, StringComparison.OrdinalIgnoreCase) ? "" : ThreadList.nameOf(words, MaxLabel);

    public static string mode(bool on) => "{\"v\":1,\"type\":\"mode\",\"on\":" + (on ? "true" : "false") + "}";
    public static string stop(int t) => "{\"v\":1,\"type\":\"stop\",\"t\":" + t.ToString(System.Globalization.CultureInfo.InvariantCulture) + "}";

    /** `ixian:agentstop:<thread>` → the number; -1 = this verb with anything else behind it; null = another verb. */
    public static int? stopVerb(string url) => !url.StartsWith(VerbPrefix, StringComparison.Ordinal) ? null
        : int.TryParse(url.AsSpan(VerbPrefix.Length), System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int n) ? n : -1;
}

/** One thread of an agent chat. Times in ms of a monotonic clock. The line "Working" ends with the answer, a moment
 *  after "idle" (the answer comes right behind it), or without a sign for SignMs. Stop stays longer: "idle" does not prove that nothing runs. */
public sealed class AgentThreadWork
{
    public const long EveryMs = 1000, SignMs = 30000, GraceMs = 1500, MoreMs = 3000, StopMs = 6000;
    public const string Silent = "silent";
    public string label = "", note = "", after = "";   // note = how the last stop ended, "" = none; after = the row that it stands behind
    public long stopAt = -1, signAt = long.MinValue / 2;
    private long lineUntil = long.MinValue, stopUntil = long.MinValue;
    private bool idle, answeredToo;

    public bool stopping => stopAt >= 0;
    public bool working(long now) => stopping || now < lineUntil;
    public bool canStop(long now) => !stopping && now < stopUntil;

    /** False = it came too soon after the last one. Only "working" has that limit. */
    public bool says(AgentWord w, long now)
    {
        if (w.what == AgentWire.Stopped) { lineUntil = stopUntil = now; if (note == Silent) note = AgentWire.Stopped; }   // later than the limit, and still true
        if (w.what != AgentWire.Working) { idle = true; lineUntil = Math.Min(lineUntil, now + GraceMs); return true; }
        if (now - signAt < EveryMs) return false;
        (signAt, label, idle, lineUntil, stopUntil) = (now, w.label, false, now + SignMs, now + SignMs);
        return true;
    }

    /** A new message of the agent came. Without "idle" before it more can follow: Stop stays until the next sign is due. */
    public void answered(long now)
    {
        lineUntil = Math.Min(lineUntil, now);
        stopUntil = Math.Min(stopUntil, idle ? now : now + MoreMs);
        answeredToo |= stopping && idle;
    }

    public void stop(string afterRow, long now) => (stopAt, after, note, answeredToo) = (now, afterRow, "", false);

    /** The stop is over: `how` = Stopped or Silent. When the whole answer came all the same, nothing was stopped and there is nothing to say. */
    public void ended(string how) => (stopAt, note, lineUntil, stopUntil) = (-1, answeredToo ? "" : how, long.MinValue, long.MinValue);
}
