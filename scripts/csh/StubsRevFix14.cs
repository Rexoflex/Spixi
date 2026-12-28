// revfix14 (P185): what the REAL Spixi/Meta/SNotificationPrefs.cs and SRequestIgnore.cs touch of the rest of the app.
namespace Force.Crc32 { public static class Crc32Algorithm { public static uint Compute(byte[] b) => 1; } }
namespace SPIXI { public static partial class Utils { public static string logSafe(string? s) => "(cleaned)"; } }
