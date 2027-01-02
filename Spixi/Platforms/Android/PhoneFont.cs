/* The phone's own font: Spixi shows the font that the phone uses for its text. The ONE place that asks
 * Android for it and gives it to a page. The rules, and what "" means: PhoneFontRules.cs. The switch: PhoneFontFlags. */
using Android.Graphics;
using Android.Graphics.Fonts;
using Android.Graphics.Text;
using SPIXI;
using System;
using System.Linq;
using System.Runtime.Versioning;
using System.Threading.Tasks;

namespace Spixi;

internal static class PhoneFont
{
    /** Found one time in the life of the process; a page that is faster than warm() waits for it. */
    private static readonly Lazy<string> block = new(find);

    /** Asks off the main thread, while the first WebView is made (the renderer's constructor). */
    internal static void warm()
    {
        if (PhoneFontFlags.On && !block.IsValueCreated) Task.Run(() => block.Value);
    }

    /** The page for a WebView with this ClassId. Never for a mini app. */
    internal static string page(string html, string? classId)
    {
        if (!PhoneFontFlags.On || SafetyRules.isMiniAppMarker(classId)) return html;
        return PhoneFontRules.page(html, block.Value);
    }

    private static string find()
    {
        try
        {
            if (OperatingSystem.IsAndroidVersionAtLeast(31))
            {
                /* The app's own resources: Resources.System does not see the font that the user picked (Android: "is not affected by Runtime Resource Overlay"). */
                var res = Android.App.Application.Context.Resources!;
                int id = res.GetIdentifier("config_bodyFontFamily", "string", "android");
                string? family = id == 0 ? null : res.GetString(id);
                if (PhoneFontRules.named(family)) return PhoneFontRules.block(ask(family!.Trim()));
            }
        }
        catch (Exception) { }
        return "";
    }

    [SupportedOSPlatform("android31.0")]
    private static PhoneFontRules.Face[] ask(string family)
    {
        using var paint = new Paint();
        PhoneFontRules.Face drawn(int weight, bool italic)
        {
            paint.SetTypeface(Typeface.Create(Typeface.Create(family, TypefaceStyle.Normal), weight, italic));
            var run = TextRunShaper.ShapeTextRun("a", 0, 1, 0, 1, 0, 0, false, paint);
            Font font = run.GetFont(0);
            /* A variable font of Android 15 has one entry for all weights: the weight that was drawn stands in the run (no override = a number near 0). */
            float over = OperatingSystem.IsAndroidVersionAtLeast(35) ? run.GetWeightOverride(0) : 0;
            /* A page draws the normal width and no other axis than weight and slant: another value that Android sets would be lost. */
            bool lost = (font.GetAxes() ?? []).Any(a => !(a.Tag is "wght" or "ital" or "slnt" || a.Tag == "wdth" && a.StyleValue == 100));
            return new(font.File?.AbsolutePath, font.File?.Length() ?? 0, font.TtcIndex, lost, over >= 1 ? (int)over : font.Style.Weight, font.Style.Slant == FontSlant.Italic);
        }
        return new[] { 400, 500, 600, 700 }.Select(w => drawn(w, false)).Append(drawn(400, true)).ToArray();
    }
}
