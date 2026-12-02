/* MemoryFlags.MemCollect: one full collection per background entry. The entry gate (at most one collection per entry,
 * never while the app is in front) and the trim levels that may collect. Pure: no MAUI type, no Core type. scripts/csh
 * executes it (MemCollectTests.cs); BackgroundMemory.cs (Android) calls it. */
namespace SPIXI;

/** One background entry per OnPause. A take of an entry passes once, only while in the background and only for the newest
 *  entry: a resume refuses a pending take, a newer pause refuses the take of an older entry. Thread-safe. */
internal sealed class MemCollectGate
{
    private readonly object sync = new object();
    private bool background = false;
    private long entry = 0, collected = 0;   // collected = the last entry that had its collection (0 = none)

    /** OnPause: in the background, a new entry; returns its number. */
    internal long pause() { lock (sync) { background = true; return ++entry; } }

    /** OnResume: in front again. */
    internal void resume() { lock (sync) background = false; }

    /** The entry number now (0 before the first pause). */
    internal long current { get { lock (sync) return entry; } }

    /** True once for `forEntry` when it is the current entry and the app is in the background; marks the entry done. */
    internal bool take(long forEntry)
    {
        lock (sync)
        {
            if (!background || forEntry != entry || collected == entry) return false;
            collected = entry;
            return true;
        }
    }
}

internal static class MemCollectRules
{
    /** The wait after OnPause: a quick switch away and back cancels it and pays nothing. */
    internal const int WaitMs = 3000;

    /** The trim hook collects only where it drops something (BACKGROUND and above); UI_HIDDEN (20, at every app switch)
     *  is left to the wait. Switch off: never. */
    internal static bool trimMayCollect(bool flagOn, int level) => flagOn && level >= TrimRules.Background;
}
