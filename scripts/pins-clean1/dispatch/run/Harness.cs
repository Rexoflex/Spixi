// The stand-ins around the two real onNavigating methods, the inputs, and the comparison.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Reflection;
using System.Text;

public class WebNavigatingEventArgs { public string Url; public bool Cancel; }
public class Friend { }
// The first statement of the real SAgentChat.onVerb is this test; every path behind it answers true.
public static class SAgentChat { public static bool onVerb(string url, object page, Friend f, ref string sent) => url.StartsWith(SPIXI.AgentChatRules.VerbPrefix, StringComparison.Ordinal); }

public abstract class PageStub
{
    public Friend friend = new Friend(); public string agentPushed = "";
    public int rec = -1; public bool workThrows; public List<string> globals = new List<string>(); public Func<string, bool> isGlobal = u => false;
    public void __rec(int n) { if (rec != -1) throw new InvalidOperationException("two rows ran"); rec = n; if (workThrows) throw new FormatException("the work of the word"); }
    protected bool onNavigatingGlobal(string url) { globals.Add(url); return isGlobal(url); }
    public string run(string url, Func<string, bool> global, bool throws)
    {
        rec = -1; globals.Clear(); isGlobal = global; workThrows = throws;
        var e = new WebNavigatingEventArgs { Url = url, Cancel = false };
        string thrown = "";
        try { GetType().GetMethod("onNavigating", BindingFlags.NonPublic | BindingFlags.Instance).Invoke(this, new object[] { null, e }); }
        catch (TargetInvocationException x) { thrown = " THROWS " + x.InnerException.GetType().Name; }
        return (rec < 0 ? "no word" : "word " + rec) + (e.Cancel ? " · cancelled" : " · NOT cancelled (the page loads it)") + " · shared verbs asked " + globals.Count + "x" + (globals.Count == 1 ? " with " + Harness.show(globals[0]) : "") + thrown;
    }
}
namespace OldSide { public partial class ContactDetails : PageStub { } }
namespace NewSide { public partial class ContactDetails : PageStub { } }

public static class Harness
{
    public static string show(string s) { var sb = new StringBuilder("\""); foreach (char c in s) sb.Append(c < 32 || c > 126 ? "\\u" + ((int)c).ToString("x4") : c.ToString()); return sb.Append('"').ToString(); }

    static List<string> inputs()
    {
        var l = new List<string>();
        string[] w = Words.All.Concat(new[] { SPIXI.AgentChatRules.VerbPrefix, SPIXI.AgentChatRules.VerbPrefix + "on", SPIXI.AgentChatRules.VerbPrefix + "off" }).Distinct().ToArray();
        foreach (string x in w)
        {
            string bare = x.TrimEnd(':');
            l.AddRange(new[] { x, bare, bare + ":", bare + "::", x + "1", x + "arg", x + "arg:1", bare + "x", bare + "x:1", x + ":1", bare.Substring(0, bare.Length - 1), bare.Substring(0, bare.Length - 1) + ":1",
                " " + x, x + " ", "\t" + x + "arg", "x" + x + "arg", bare.ToUpperInvariant(), bare.ToUpperInvariant() + ":1", "ixian:other:" + x + "arg", "http://host/?q=" + x + "arg",
                // signs that a comparison by culture passes over, and signs that only look the same
                x.Insert(Math.Min(8, x.Length), "\u00ad") + "arg", x.Insert(Math.Min(8, x.Length), "\u200b") + "arg", x.Insert(Math.Min(8, x.Length), "\u200d"), "\ufeff" + x + "arg", x.Replace("i", "\u0131") + "arg", x.Replace("i", "\u0130"), x.Replace("a", "a\u0301"), x + "\0", "\0" + x,
                // what the WebView can send encoded: the page decodes one time
                Uri.EscapeDataString(x) + "arg", x.Replace(":", "%3A") + "arg", x.Replace("i", "%69") + "arg", x + "a+b%20c", x + "%", x + "%zz", x + "%25" });
        }
        foreach (string a in w) foreach (string b in w) if (a != b) { l.Add(a + b); l.Add(a + "x" + b + "1"); }   // two words in one address: the order of the rows decides
        l.AddRange(new[] { "", " ", "ixian", "ixian:", "ixian::", ":", "file", "file:", "file:///android_asset/html/contact_details.html", " file:///x", "FILE:///x", "File:x", "xfile:x", "http://example.com/", "https://example.com/file:", "about:blank", "javascript:1", "data:text/html,x", "ixian:unknown", "ixian:unknown:1", "IXIAN:BACK", "ixian:Back", "ixian:back\n", "ixian:onload?x", "ixian:onload#x" });
        return l.Distinct().ToList();
    }

    public static int Main(string[] args)
    {
        var o = new OldSide.ContactDetails(); var n = new NewSide.ContactDetails();
        List<string> ins = inputs(); int rows = 0, diff = 0; var table = new List<string>();
        bool icu = "ixian:enable\u00adNotifications".StartsWith("ixian:enableNotifications", false, CultureInfo.GetCultureInfo("en-US"));
        Console.WriteLine("## " + ins.Count + " addresses · " + Words.OldCount + " words before, " + Words.NewCount + " now · comparison by culture is " + (icu ? "ON (ICU)" : "OFF: the run proves less") );
        var modes = new (string name, Func<string, bool> global, bool throws)[] { ("no shared verb", u => false, false), ("every address is a shared verb", u => true, false), ("a shared verb takes the addresses with 'a'", u => u.Contains('a'), false), ("the work of the word throws", u => false, true) };
        foreach (string culture in new[] { "", "en-US", "tr-TR", "de-DE", "ja-JP", "th-TH", "ar-SA" })
        {
            CultureInfo.CurrentCulture = CultureInfo.GetCultureInfo(culture);
            foreach (var m in modes)
                foreach (string url in ins)
                {
                    string a = o.run(url, m.global, m.throws), b = n.run(url, m.global, m.throws); rows++;
                    if (a != b) { diff++; if (diff <= 25) Console.WriteLine("DIFFERENT [" + (culture == "" ? "invariant" : culture) + ", " + m.name + "] " + show(url) + "\n   before: " + a + "\n   now:    " + b); }
                    if (culture == "" && m.name == "no shared verb") table.Add(show(url) + " -> " + a);
                }
        }
        if (args.Contains("--table")) foreach (string t in table) Console.WriteLine(t);
        var hit = new HashSet<string>(table.Select(t => t.Substring(t.IndexOf(" -> ") + 4).Split(' ')[0] == "word" ? t.Substring(t.IndexOf(" -> ") + 4).Split(' ')[1] : "-"));
        Console.WriteLine("## words that ran at least one time: " + (hit.Count - (hit.Contains("-") ? 1 : 0)) + " of " + Words.OldCount);
        Console.WriteLine(diff == 0 && icu ? "DISPATCH EQUAL: " + rows + " rows (7 cultures x 4 runs x " + ins.Count + " addresses)" : "DISPATCH NOT EQUAL: " + diff + " of " + rows + " rows differ" + (icu ? "" : " (no ICU)"));
        return diff == 0 && icu ? 0 : 1;
    }
}
