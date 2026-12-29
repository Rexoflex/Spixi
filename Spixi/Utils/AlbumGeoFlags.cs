using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;

namespace SPIXI;

/* One switch; OFF = a received photo reaches the page without its album first, and the bubble grows with each photo (the cap `albumGeo` tells the
 * page). Absent = ON; a stored 0 acts only in dev mode; a store that throws keeps it ON. Read once, by SpixiFlags.init. */
public static class AlbumGeoFlags
{
    public const string Key = "flagD2AlbumGeo";
    public static bool On { get; private set; } = true;

    internal static void read()
    {
        try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(Key, 1)); } catch (Exception) { On = true; }
        try { Logging.info(flagsLine(On)); } catch (Exception) { }
    }

    public static string flagsLine(bool on) => "[FLAGS] albumgeo on=" + (on ? 1 : 0);
}
