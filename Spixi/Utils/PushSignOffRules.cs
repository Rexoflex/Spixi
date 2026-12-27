/* The sign-off at Delete account (Android: SPushService.signOff) — the PURE half: does a request of the sign-off still wait in the push SDK?
 * The SDK keeps the requests that it has not sent yet as one JSON text in its own preferences and takes one out when the server has answered it. It has no call that
 * says so, so that text is read. The two names and the words below stand in the source of the version in Spixi.csproj (OneSignal-Android-SDK 5.9.7: PreferenceStores.ONESIGNAL,
 * ModelStore and OperationModelStore "operations", the names in the four operation executors). LOOK AT THEM AGAIN WHEN THE PACKAGE CHANGES. A text that is
 * missing says "still waits": then the consent stays and the next start looks again, and nothing is lost.
 * No Android type: the harness runs it (scripts/csh/PushFixTests.cs). */
namespace SPIXI;

public static class PushSignOffRules
{
    public const long LookMs = 30000;   // the SDK collects requests for 5 s and writes its list 0.2 s after a change
    public const string SdkStore = "OneSignal", SdkRequests = "MODEL_STORE_operations";

    /* The sign-off itself (delete-tag, update-subscription) and what it can wait for: a phone or a tag that the server does not know yet. The counts of
     * the sessions are not in the list: a new one comes at each return to the app. */
    private static readonly string[] Ours = { "delete-tag", "set-tag", "update-subscription", "create-subscription", "transfer-subscription", "login-user" };

    public static bool waits(string? stored) => stored == null || System.Array.Exists(Ours, name => stored.Contains("\"name\":\"" + name + "\""));
}
