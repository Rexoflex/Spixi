using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;

namespace SPIXI
{
    /* Two switches, one per change; OFF = the old path. QrAmountStrict: an amount that comes from outside the keypad (a
     * scanned QR, a payment request) is taken only when the whole text is a plain amount, else the send page opens with
     * no amount and says so. KnownContactPhoto: the "Already in your contacts" card shows the contact's photo. Absent = ON;
     * a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); read lazily, once per process; the one [FLAGS] line
     * holds fixed words and 0|1 only. */
    public static class Fixb6Flags
    {
        public const string QrAmountStrictKey = "flagQrAmountStrict";
        public const string KnownContactPhotoKey = "flagKnownContactPhoto";
        public static bool QrAmountStrict => (bits() & 1) != 0;
        public static bool KnownContactPhoto => (bits() & 2) != 0;
        private static int state = -1;   // -1 = not read yet, else the two switches as bits 1, 2

        private static int bits()
        {
            int b = System.Threading.Volatile.Read(ref state);
            if (b >= 0) return b;
            b = read();
            if (System.Threading.Interlocked.CompareExchange(ref state, b, -1) == -1) { try { Logging.info(flagsLine(b)); } catch (Exception) { } }
            return System.Threading.Volatile.Read(ref state);
        }

        /** A store that throws keeps both ON. Logs nothing. */
        internal static int read()
        {
            try
            {
                bool dev = Preferences.Default.Get("devMode", false);
                return (S16PassRules.effectiveFlag(dev, Preferences.Default.Get(QrAmountStrictKey, 1)) ? 1 : 0)
                    | (S16PassRules.effectiveFlag(dev, Preferences.Default.Get(KnownContactPhotoKey, 1)) ? 2 : 0);
            }
            catch (Exception) { return 3; }
        }

        public static string flagsLine(int b) => "[FLAGS] fixb6 qramount=" + (b & 1) + " knownphoto=" + (b >> 1 & 1);
    }
}
