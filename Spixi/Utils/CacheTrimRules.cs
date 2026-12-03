/* The cache trim's rule (MemoryFlags.CacheTrim): at which trim level the app's own memory caches go, and which localized
 * shell documents stay. Pure: no MAUI type, no Core type. scripts/csh executes it (CacheTrimTests.cs);
 * SpixiContentPage.cacheTrim calls it. */
namespace SPIXI;

internal static class CacheTrimRules
{
    /** The localized documents a trim keeps: chat.html is the costly one to localize again (about 1 MB of source);
     *  index.html is the home page, live for the whole process. */
    internal const string KeepChat = "chat.html";
    internal const string KeepHome = "index.html";

    /** BACKGROUND and above with the switch on; below it (UI_HIDDEN at every app switch, the RUNNING_* levels) nothing. */
    internal static bool drops(bool flagOn, int level) => flagOn && level >= TrimRules.Background;

    /** Ordinal (string ==): the keys are the file names the pages pass to generatePage. */
    internal static bool keepShell(string? file) => file == KeepChat || file == KeepHome;
}
