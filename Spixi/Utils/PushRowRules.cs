/* The Settings row "Instant delivery via OneSignal" behind its own switch (PushRowFlags.On, key flagPushRow) — the PURE half.
 *   Switch OFF (DefaultOn: absent, or no dev mode): no `pushProvider` cap and no seed, so the page shows no row; the verb
 *     ixian:notifPushProvider: stores, applies and echoes nothing and logs RefusedLine; every reader of
 *     SNotificationPrefs.pushProviderEnabled gets On whatever is stored (OneSignal always used, as in the legacy app), so the
 *     Off path and its unsubscribe are unreachable; a STORED Off is kept, and the push start opts such a device in again
 *     through the existing On path (optInAtStart).
 *   Switch ON (dev mode only): the row, the stored value and the Off path as without the switch.
 *   No push provider (Windows, Mac): no row whatever the switch says.
 * No MAUI, no Core type: the harness runs it (scripts/csh/PushRowTests.cs). */
namespace SPIXI;

public static class PushRowRules
{
    public const bool DefaultOn = false;
    public const string RefusedLine = "SettingsPage: push provider verb refused, the row is out of this build";

    /** The switch from the stored int (-1 = absent): a stored 1 or 0 acts only in dev mode; anything else = the default. */
    public static bool effective(bool devMode, int stored) => devMode && (stored == 0 || stored == 1) ? stored == 1 : DefaultOn;

    /** The push preference every reader gets: the stored value with the switch ON, On with it OFF. */
    public static bool preference(bool switchOn, bool stored) => !switchOn || stored;

    /** The `pushProvider` cap and the seed of the row: a push provider exists and the switch is ON. */
    public static bool capGiven(bool supported, bool switchOn) => supported && switchOn;

    /** The verb ixian:notifPushProvider: is taken only with the switch ON. */
    public static bool verbTaken(bool switchOn) => switchOn;

    /** At the push start: a stored Off under the switch OFF is opted in again. */
    public static bool optInAtStart(bool switchOn, bool stored) => !switchOn && !stored;

    public static string flagsLine(bool on) => "[FLAGS] pushrow on=" + (on ? 1 : 0);
}
