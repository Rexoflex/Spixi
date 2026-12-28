// A small model of what PhoneFont.cs asks: the signatures are those of Mono.Android (dotnet/android, PublicAPI/API-36); the answers are Android's rules as
// read in its source (Typeface.getSystemDefaultTypeface: a name that is not known gives the default; Resources.getSystem: no overlay). It is not Android.
using System;
using System.Collections.Generic;
using System.Linq;

static class Phone
{
    public static int Sdk = 34, Asked, Drawn;
    public static string? Overlay = "sans-serif";        // config_bodyFontFamily in the app's own resources; null = no such text
    public static bool Throws;
    public static readonly Dictionary<string, (string Path, int Weight, bool Italic, int Ttc)[]> Families = new();
    public static float VarValue;
    public static string? VarAxis;                       // the family is one variable file with one entry for all weights (Android 15); another axis than wght stands here
    public static readonly Dictionary<string, long> Files = new();
}
namespace Android.Content.Res
{
    public class Resources
    {
        public static Resources? System => throw new InvalidOperationException("Resources.System does not see the font that the user picked");
        public virtual int GetIdentifier(string? name, string? defType, string? defPackage) { Phone.Asked++; return Phone.Overlay != null && name == "config_bodyFontFamily" && defType == "string" && defPackage == "android" ? 7 : 0; }
        public virtual string GetString(int id) => id == 7 ? Phone.Overlay! : throw new InvalidOperationException("Resources$NotFoundException");
    }
}
namespace Android.Content { public class Context { public Res.Resources? Resources { get; } = new(); } }
namespace Android.App { public static class Application { public static Content.Context Context { get; } = new(); } }
namespace Java.IO { public class File(string path) { public virtual string AbsolutePath => path; public virtual long Length() => Phone.Files.GetValueOrDefault(path); } }
namespace Android.Graphics
{
    public enum TypefaceStyle { Normal = 0 }
    public class Typeface
    {
        internal string family = ""; internal int weight; internal bool italic;
        public static Typeface? Create(string? familyName, TypefaceStyle style) => new() { family = familyName != null && Phone.Families.ContainsKey(familyName) ? familyName : "sans-serif", weight = 400 };
        public static Typeface Create(Typeface? family, int weight, bool italic) => new() { family = family?.family ?? "sans-serif", weight = weight, italic = italic };
    }
    public class Paint : IDisposable { internal Typeface? face; public virtual Typeface? SetTypeface(Typeface? typeface) => face = typeface; public void Dispose() => face = null; }
}
namespace Android.Graphics.Fonts
{
    public enum FontSlant { Upright = 0, Italic = 1 }
    public class FontStyle { public int Weight { get; init; } public FontSlant Slant { get; init; } }
    public class FontVariationAxis(string tag, float value) { public string? Tag => tag; public float StyleValue => value; }
    public class Font { internal FontVariationAxis[]? axes; public FontVariationAxis[]? GetAxes() => axes; public Java.IO.File? File { get; init; } public int TtcIndex { get; init; } public FontStyle Style { get; init; } = new(); }
}
namespace Android.Graphics.Text
{
    public class PositionedGlyphs { internal Fonts.Font font = new(); internal float over = 1E-45f; public float GetWeightOverride(int index) => Phone.Sdk >= 35 && index == 0 ? over : throw new InvalidOperationException("NoSuchMethodError"); public Fonts.Font GetFont(int index) => index == 0 ? font : throw new ArgumentOutOfRangeException(); }
    public class TextRunShaper
    {
        public static PositionedGlyphs ShapeTextRun(string text, int start, int count, int contextStart, int contextCount, float xOffset, float yOffset, bool isRtl, Paint paint)
        {
            Phone.Drawn++;
            if (Phone.Throws) throw new InvalidOperationException("java");
            var want = paint.face!;
            var f = Phone.Families[want.family].OrderBy(x => x.Italic == want.italic ? 0 : 1).ThenBy(x => Math.Abs(x.Weight - want.weight)).First();
            bool var1 = Phone.VarAxis != null && want.family != "sans-serif";
            return new() { over = var1 && want.weight != f.Weight ? want.weight : 1E-45f, font = new() { axes = var1 ? [new("wght", 400), new(Phone.VarAxis!, Phone.VarValue)] : null, File = f.Path == "" ? null : new(f.Path), TtcIndex = f.Ttc, Style = new() { Weight = f.Weight, Slant = f.Italic ? Fonts.FontSlant.Italic : Fonts.FontSlant.Upright } } };
        }
    }
}
namespace IXICore.Meta { public static class Logging { public static readonly List<string> lines = new(); public static void info(string s) { lock (lines) lines.Add(s); } } }
namespace SPIXI
{
    public static class PhoneFontFlags { public static bool On = true; }
    public static class SafetyRules { public static bool isMiniAppMarker(string? id) => id == "miniapp"; }
}
