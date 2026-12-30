/* The phone's own font: Spixi shows the font that the phone uses for its text (WhatsApp does the same). The ONE place that asks
 * Android for it and gives it to a page. The rules, and what "" means: PhoneFontRules.cs. The switch: PhoneFontFlags. */
using Android.Graphics;
using Android.Graphics.Fonts;
using Android.Graphics.Text;
using IXICore.Meta;
using SPIXI;
using System;
using System.Diagnostics;
using System.Linq;
using System.Runtime.Versioning;
using System.Threading;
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
        string css = block.Value;
#if SPIXI_DEV_COEXIST
        if (css.Length > 0 && Interlocked.Exchange(ref asked, 1) == 0) css += Probe;
#endif
        return PhoneFontRules.page(html, css);
    }

#if SPIXI_DEV_COEXIST
    /** A test build only: the first page says in the log if it draws with the phone's font. used = a text in the font has another width than in the
     *  fallback alone (a file that was refused or late has the same); body = the page's own text asks for the font first. */
    private const string Probe = """
        <script>addEventListener("load",function(){setTimeout(function(){try{
        var f='"Spixi Phone Font"',s=document.createElement("span"),w=function(n){s.style.fontFamily=n;return s.getBoundingClientRect().width};
        s.style.cssText="position:absolute;visibility:hidden;white-space:nowrap;font-size:99px";s.textContent="Hamburgefonstiv 0123";document.body.appendChild(s);
        var used=w(f+",monospace")!==w("monospace");s.remove();
        console.info("[FONT] page used="+(used?1:0)+" body="+(getComputedStyle(document.body).fontFamily.indexOf(f)===0?1:0));
        }catch(e){}},300)})</script>
        """;
    private static int asked;
#endif

    private static string find()
    {
        var watch = Stopwatch.StartNew();
        string css = "", end = "old";   // the line in the log of a test build: Android 11 or older · no name · an exception · no change, and why · own font, and its files
        try
        {
            if (OperatingSystem.IsAndroidVersionAtLeast(31))
            {
                /* The app's own resources: Resources.System does not see the font that the user picked (Android: "is not affected by Runtime Resource Overlay"). */
                var res = Android.App.Application.Context.Resources!;
                int id = res.GetIdentifier("config_bodyFontFamily", "string", "android");
                string? family = id == 0 ? null : res.GetString(id);
                end = "unnamed";
                if (PhoneFontRules.named(family))
                {
                    end = "error";
                    var drawn = ask(family!.Trim());
                    css = PhoneFontRules.block(drawn);
                    end = css.Length == 0 ? "same " + PhoneFontRules.why(drawn) : "own files=" + string.Join(",", drawn.Select(PhoneFontRules.name).Distinct());
                }
            }
        }
        catch (Exception) { css = ""; }
#if SPIXI_DEV_COEXIST
        try { Logging.info("[FONT] " + end + " ms=" + watch.ElapsedMilliseconds); } catch (Exception) { }
#endif
        return css;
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
