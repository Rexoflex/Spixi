/* The phone's own font on Android — the PURE half: which files Android's answer may give, the block that a page gets for them,
 * and its place in the page. No Android type, no MAUI: the harness runs it (scripts/csh/PhoneFontTests.cs). PhoneFont.cs asks
 * Android and gives the block to our pages. Any doubt = "" = the page as it is. */
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;

namespace SPIXI;

public static class PhoneFontRules
{
    /** The font that Android drew one letter with: its file, the bytes of the file, its place in a collection, does Android set
     *  something in it that a page would lose, and its weight and slant. */
    public readonly record struct Face(string? Path, long Bytes, int Ttc, bool Lost, int Weight, bool Italic);

    public const string Family = "Spixi Phone Font";

    /** The value of --font-ui-native in tokens.css: it stands behind the phone's font. A pin holds the two equal. */
    public const string Stack = "system-ui, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, sans-serif";

    /** What each rule says beside the file. optional: a file that is late is not used on that page, so no text is missing and none jumps.
     *  The three numbers are Roboto's own (hhea 1900, -500, 0 of 2048): the lines and the place of the text in them are those of today. */
    public const string Manner = "font-display:optional;ascent-override:92.77%;descent-override:24.41%;line-gap-override:0%";

    public const long MaxBytes = 2 * 1024 * 1024;   // each page reads the file again

    /** A folder of fonts on a partition that Android mounts read-only, then one plain file name (it goes into CSS and HTML as it is). */
    private static readonly Regex File = new(@"\A/(system|system_ext|product|vendor)/fonts/[A-Za-z0-9_-][A-Za-z0-9._-]*\.([tT][tT][fF]|[oO][tT][fF])\z", RegexOptions.CultureInvariant);

    /** Does Android name a font of its own for text? "sans-serif" is Roboto: the pages have it already. */
    public static bool named(string? family) => !string.IsNullOrWhiteSpace(family) && family.Trim() != "sans-serif";

    private static bool ok(Face f) => f.Path != null && File.IsMatch(f.Path) && f.Bytes is > 0 and <= MaxBytes && f.Ttc == 0 && !f.Lost && f.Weight is >= 1 and <= 1000;

    /** The block for a page: one preload and one @font-face for each file, and the family in front of the stack; "" = no change.
     *  `plain` = the font of "sans-serif" (a family that Android does not know gives it back); `drawn` = the answers, the plain
     *  text weight first. One answer that is not ok = no change at all.
     *  A file that answers for two weights is a variable font: its rule spans them. A weight with no file of its own has no
     *  rule: the browser takes the nearest one, or makes it. */
    public static string block(Face plain, IReadOnlyList<Face> drawn)
    {
        if (drawn.Count == 0 || drawn[0].Italic || drawn[0].Path == plain.Path || !drawn.All(ok)) return "";
        var files = drawn.GroupBy(f => f.Path!, StringComparer.Ordinal).Select(g => (Url: "file://" + g.Key, Min: g.Min(f => f.Weight), Max: g.Max(f => f.Weight), Italic: g.All(f => f.Italic))).ToList();
        return string.Concat(files.Select(f => "<link rel=\"preload\" as=\"font\" href=\"" + f.Url + "\">")) + "<style>"
            + string.Concat(files.Select(f => "@font-face{font-family:\"" + Family + "\";src:url(\"" + f.Url + "\");font-weight:" + f.Min + (f.Max > f.Min ? " " + f.Max : "")
                + ";font-style:" + (f.Italic ? "italic" : "normal") + ";" + Manner + "}"))
            + ":root{--font-ui-native:\"" + Family + "\"," + Stack + "}</style>";
    }

    /** The page with the block as the last thing of its head (behind the tokens); a page with no head, or no block = the page itself. */
    public static string page(string html, string block)
    {
        int at = block.Length == 0 ? -1 : html.IndexOf("</head>", StringComparison.Ordinal);
        return at < 0 ? html : string.Concat(html.AsSpan(0, at), block, html.AsSpan(at));
    }
}
