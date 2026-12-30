/* The small rules of the app lock's cover. Pure: no MAUI type, no log; the harness runs this file (scripts/csh/LockGuardTests.cs).
 * Nothing here unlocks: every rule only covers more, or tries a lock again. */
namespace SPIXI
{
    public static class LockGuardRules
    {
        /** New tries after a failed show, in a row, and the wait before each. After the last one the app stays covered. */
        public const int MaxShowAgain = 5;
        public const int ShowAgainMs = 1000;

        /** Do the pages under a lock take no key now? A lock on the screen (shown in place, or on Windows a modal page) · a lock staging
         *  behind the open page · the opaque cover that waits for a lock. The cover of a plain background (no lock decided) does not
         *  count: no key arrives there. */
        public static bool keysCovered(bool lockShown, bool lockStaging, bool coverWaitsForLock) => lockShown || lockStaging || coverWaitsForLock;

        public static bool showAgain(int triesDone, bool latchUp) => latchUp && triesDone < MaxShowAgain;

        /** The app counts as locked, but no lock is on screen, staging or on its way. A negative age (a clock moved back) is not "just now". */
        public static bool lockLost(bool latchUp, bool lockInReach, double sincePresent, double presentSeconds) => latchUp && !lockInReach && !(sincePresent >= 0 && sincePresent <= presentSeconds);
    }
}
