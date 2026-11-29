using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

namespace SPIXI
{
    /** ★★ #1106: the chat bubble's link rule in C# (pure — Spixi-UnitTests/LinkRuleTests.cs executes it). */
    public static class LinkRule
    {
        /* —— the link rule: a PORT of src/components/link-rule.js (moved from message-bubble.js in S20) URL_RE + linkifyPlain (pattern, flags, the
         * glued-token guard, the trailing-punctuation and unbalanced-paren trims, the 4096 cap). The mention split
         * that runs before linkify in the shell is not ported: a URL-shaped word INSIDE a multi-word @mention lists
         * as a link here (stated in #1106). The smoke pin compares BARE_TLDS and the three alternatives. —— */
        public const string BareTlds = "com|org|net|io|ai|app|dev|co|me|xyz|info|news|link|site|online|network|finance|exchange|market|money|cash|gg|tv|sh|so|to|us|uk|de|fr|es|it|nl|pl|cz|sk|ch|at|se|no|fi|dk|be|pt|gr|hr|rs|ba|si|hu|ro|bg|eu|ca|au|nz|jp|kr|in|br|mx|ar|za|tr|il|ae|sg|hk|tw|id|th|vn|ph|my";
        public const string UrlPattern =
            "https?:\\/\\/[^\\s<>\"']+" +
            "|www\\.[^\\s<>\"']+" +
            "|[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\\.(?:" + BareTlds + ")(?:\\/[^\\s<>\"']*)?";
        private static readonly Regex UrlRe = new Regex(UrlPattern, RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(200));
        private static readonly Regex GluedPrev = new Regex("[A-Za-z0-9_@.\\-\\/]", RegexOptions.CultureInvariant);   // JS \w is ASCII
        public const int LinkifyMax = 4096;

        /** The links in one text, in order, exactly as the chat bubble would linkify them (display form). */
        public static List<string> extract(string? text)
        {
            List<string> links = new List<string>();
            foreach (Span sp in spans(text))
            {
                links.Add(sp.url);
            }
            return links;
        }

        /** One link: [start, end) in the text (UTF-16 units; end = start + url.Length) and its display form. */
        public readonly struct Span
        {
            public readonly int start, end;
            public readonly string url;
            public Span(int start, int end, string url) { this.start = start; this.end = end; this.url = url; }
        }

        /** ★ S20 F (#46 r1 MINOR-1, #1378): the links WITH their positions — src/components/link-rule.js urlSpans (the format
         *  strip, stripFormat of src/components/msg-format.js, keeps a URL opaque to the marks). The same rule as extract, which reads it. */
        public static List<Span> spans(string? text)
        {
            List<Span> outList = new List<Span>();
            if (string.IsNullOrEmpty(text) || text.Length > LinkifyMax)
            {
                return outList;
            }
            MatchCollection ms;
            try
            {
                ms = UrlRe.Matches(text);
                foreach (Match m in ms)
                {
                    if (m.Index > 0 && GluedPrev.IsMatch(text[m.Index - 1].ToString()))
                    {
                        continue;
                    }
                    string url = m.Value.TrimEnd('.', ',', '!', '?', ';', ':');
                    while (url.EndsWith(")") && url.Split('(').Length < url.Split(')').Length)
                    {
                        url = url.Substring(0, url.Length - 1);
                    }
                    if (url.Length > 0)
                    {
                        outList.Add(new Span(m.Index, m.Index + url.Length, url));
                    }
                }
            }
            catch (RegexMatchTimeoutException)
            {
                // the shell's own cap keeps real text far below this; a pathological text lists no more links
            }
            return outList;
        }

    }
}
