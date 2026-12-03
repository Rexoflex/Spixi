/* The developer-build state line of the three memory switches: `[P1] ` + MemoryFlags.flagsBody (SpixiFlags.cs), fixed words
 * and 0|1, written once per process at the first read. It lives here because SpixiFlags.cs logs its [FLAGS] lines through
 * Logging only (pins-photo1a/a-open a3). A store build compiles none of this. */
#if SPIXI_DEV_COEXIST
namespace SPIXI;

internal static class MemoryFlagsLine
{
    internal static void state(int b) => P1Perf.line(MemoryFlags.flagsBody(b));
}
#endif
