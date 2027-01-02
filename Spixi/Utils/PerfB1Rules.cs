/* The one [FLAGS] line of the four runtime speed switches. No MAUI, no Core type: the harness runs it
 * (scripts/csh/PerfB1FlagsTests.cs). SpixiFlags.init reads the preferences. */
namespace SPIXI
{
    public static class PerfB1Rules
    {
        /** The one start line of these four switches: fixed words and 0|1 only. */
        public static string flagsLine(bool warmIdle, bool spareRearm, bool spareKeep, bool noEmptyDetail)
        {
            return "[FLAGS] warmidle=" + b(warmIdle) + " sparerearm=" + b(spareRearm) + " sparekeep=" + b(spareKeep)
                + " noemptydetail=" + b(noEmptyDetail);
        }

        private static string b(bool v) => v ? "1" : "0";
    }
}
