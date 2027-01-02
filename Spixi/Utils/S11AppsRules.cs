/* The pure half of the Apps tab pre-push (the harness runs it: scripts/csh/S11AppsTests.cs).
 * The call site is MAUI-bound (HomePage.scheduleAppsPrePush, next to the wallet one).
 *
 * Without it nothing pushes the installed list at boot (UIHelpers.shouldRefreshApps starts false, so the tick's
 * loadApps(false) returns), and the FIRST entry of the Apps tab of every document runs loadApps(true) ON THE UI
 * THREAD: per app a file check, a file read + base64 of icon.png on a cache miss (Utils.imageToDataUri), one
 * EvaluateJavaScript per row with that data URI, then reloadScreen() on every chat page.
 * The pre-push does the same forced push earlier, on the pool, while the user is still on another tab.
 *
 *   · AppsPrePushDelayMs — after bootDropped AND onload (S10FixRules.PrePushGate, a second instance), LATER than the
 *     wallet's S10FixRules.PrePushDelayMs so the two bursts never share the WebView's script queue
 *   · appsPrePush        — only a never-fed document, only while Apps is not the current tab (its entry pushes then)
 *   · reloadChatPages    — the pre-push of an unchanged list does not reload the chat pages (loadMessages)
 *   · appsLatchAfterBurst — the latch that a finished burst may set (the same rule as the wallet's) */
using System;

namespace SPIXI
{
    public static class S11AppsRules
    {
        /** ms after the second of ixian:bootDropped / ixian:onload. > S10FixRules.PrePushDelayMs (1200): the wallet burst first. */
        public const int AppsPrePushDelayMs = 2000;

        /** Pre-push the installed apps? Once per document (the caller latches), only while the document was never fed and
         *  the Apps tab (tab3) is not the current tab. */
        public static bool appsPrePush(bool fed, string? currentTab)
        {
            return !fed && !string.Equals(currentTab, "tab3", StringComparison.Ordinal);
        }

        /** Reload every chat page after an apps push? Yes, unless this push is the pre-push of an UNCHANGED list (a fresh
         *  home document's first feed: the chat pages hold nothing stale, and their reload re-flushes the messages of a chat
         *  the user may be reading). A changed list (shouldRefreshApps was raised) always reloads them. */
        public static bool reloadChatPages(bool listChanged, bool prePush)
        {
            return listChanged || !prePush;
        }

        /** appsPushedToShell after a loadApps burst: true only if the document could receive the rows (pageLoaded) AND it
         *  is still the document that the burst was for: the generation read BEFORE clearApps equals the one now. A reload
         *  during the burst resets the latch and bumps the generation, so an OLD burst that ends afterwards cannot latch
         *  the fresh document as fed (OpenPerfRules.walletLatchAfterBurst is the wallet twin). */
        public static bool appsLatchAfterBurst(bool pageLoaded, int genAtBurst, int genNow)
        {
            return pageLoaded && genAtBurst == genNow;
        }
    }
}
