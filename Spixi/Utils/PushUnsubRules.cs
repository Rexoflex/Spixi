/* The push unsubscribe of Android (SPushService.sendUnsubscribeIfOwed) — the PURE half. While the push provider switch is Off
 * the app sends OneSignal's own opt-out request itself (consent stays withdrawn, so the SDK's own opt-out cannot leave its queue):
 * atTrigger = may a try start; atAnswer = what an answer proves; url / body = the request, built only from checked parts
 * (null when a part fails its check). No MAUI, no Core type: the harness runs it (scripts/csh/PushUnsubTests.cs). */
namespace SPIXI;

public enum PushUnsubStep { None, Send, Done, Later }

public static class PushUnsubRules
{
    public const long GapMs = 60000;   // an automatic trigger (the phone online again) waits this long after the last try

    /** Send only when: Off, not yet proven, the SDK up, online, a server id (a UUID; "" = none yet), a token of the allowed
     *  characters, no call in flight, and not an automatic trigger within GapMs of the last try. When all but the last two
     *  hold, an automatic trigger with a call in flight or within the gap gives Later (try again one gap later); a call in
     *  flight gives None to the switch and the start (a stale answer asks again by itself); any other failing condition gives
     *  None. */
    public static PushUnsubStep atTrigger(bool enabled, bool done, bool ready, bool online, bool busy, bool auto, long sinceLastMs, string? id, string? token) =>
        !enabled && !done && ready && online && isUuid(id) && isToken(token)
            ? (auto && (busy || sinceLastMs < GapMs) ? PushUnsubStep.Later : busy ? PushUnsubStep.None : PushUnsubStep.Send) : PushUnsubStep.None;

    /** moved = the switch is used between the send and the answer: the answer is stale (Off at the answer = ask again). Otherwise only
     *  OneSignal's server answer proves it: 2xx (disabled) or 404 / 410 (no such subscription); anything else stays owed. */
    public static PushUnsubStep atAnswer(int status, bool enabled, bool moved) =>
        moved ? (enabled ? PushUnsubStep.None : PushUnsubStep.Send)
        : (status >= 200 && status <= 299) || status == 404 || status == 410 ? PushUnsubStep.Done : PushUnsubStep.None;

    public static string? url(string? appId, string? id) => isUuid(appId) && isUuid(id) ? "https://api.onesignal.com/apps/" + appId + "/subscriptions/" + id : null;

    public static string? body(string? token) =>
        isToken(token) ? "{\"subscription\":{\"type\":\"AndroidPush\",\"token\":\"" + token + "\",\"enabled\":false,\"notification_types\":-2}}" : null;

    /** 36 characters: hex digits (either case) in groups 8-4-4-4-12, joined by '-'. */
    private static bool isUuid(string? s) =>
        s != null && s.Length == 36 && System.Linq.Enumerable.All(System.Linq.Enumerable.Range(0, 36), i => i == 8 || i == 13 || i == 18 || i == 23 ? s[i] == '-' : System.Uri.IsHexDigit(s[i]));

    /** 1 to 4,096 characters, each of A-Z a-z 0-9 _ : - (nothing that a JSON string would have to escape). */
    private static bool isToken(string? s) =>
        s != null && s.Length >= 1 && s.Length <= 4096 && System.Linq.Enumerable.All(s, c => c >= 'A' && c <= 'Z' || c >= 'a' && c <= 'z' || c >= '0' && c <= '9' || c == '_' || c == ':' || c == '-');
}
