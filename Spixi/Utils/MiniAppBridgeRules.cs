using System;

namespace SPIXI
{
    /** The mini app bridge listens to the main page only (private note, 2960). Pure: the harness runs this file (scripts/csh/MiniAppBridgeTests.cs). */
    public static class MiniAppBridgeRules
    {
        /** true = the platform code cancels the navigation and raises no Navigating event. Not from the main page of a mini app: only a local
         *  file goes on, by the same test as MiniAppPage.onNavigating. A WebView that is no mini app is never refused here. */
        public static bool refuse(bool miniApp, bool fromMainPage, string? url) =>
            miniApp && !fromMainPage && url?.StartsWith("file:", StringComparison.OrdinalIgnoreCase) != true;

        /** The one log line of a refusal, once per WebView: fixed words, never the address. */
        public const string RefusedLine = "MiniAppPage: a navigation was dropped (the bridge listens to the main page only)";
    }
}
