/* The Windows title bar is the WINDOWS LOOK only: MAUI's default bar in the system colours, with the caption
 * of the app's name (the logo is already in the rail). Nothing reads the old dev preference `devTitleBarWay` any more, so a
 * stored value acts as nothing; the preference itself goes with the wipe (Preferences.Clear).
 * Pure; the harness compiles and runs it (scripts/csh/DtTitleBarTests.cs). */
namespace SPIXI
{
    public static class DtTitleBarRules
    {
        /** The caption of the Windows title bar. */
        public const string Title = SPIXI.Meta.AppEdition.Name;
    }
}
