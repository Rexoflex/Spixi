// The two real classes, driven with one table: host × case × address (Apple: once as a tapped link, once as any other navigation). One line per navigation:
//   <platform>|<host>|<case>|<address> → <what was called, in order> → <stopped / goes on>
// bridge-run.mjs compares the lines of the main page with the same run over the code before the batch.
using System;
using System.Linq;
using WebKit;

string[] words = { "ixian:onload:0.5", "ixian:back", "ixian:getStorageDatakey", "ixian:action{}", "xa:e30=", "https://example.org/", "about:blank", "data:text/html,x", "file:///app/index.html", "FILE:///app/two.html" };
(string name, bool has, string? id)[] hosts = { ("miniapp", true, "miniapp"), ("shell", true, null), ("scan", true, "scan"), ("none", false, null) };
int red = 0, rows = 0;
const string Dropped = "warn MiniAppPage: a navigation was dropped (the bridge listens to the main page only)";

void check(string plat, string host, string from, string word, bool main, bool newWindow, bool stopped, bool first)
{
    if (!main && host == "miniapp" && !args.Contains("--check")) return;
    string calls = string.Join(" ; ", T.calls);
    Console.WriteLine($"{plat}|{host}|{from}|{word} → {(calls == "" ? "nothing" : calls)} → {(stopped ? "stopped" : "goes on")}");
    if (main || host != "miniapp") return;
    rows++;
    bool local = word.StartsWith("file:", StringComparison.OrdinalIgnoreCase), remote = word.StartsWith("https:");
    // a local file goes the way it went before; everything else stops with no event, and one fixed line at the first refusal of the WebView
    string want = local ? "event " + word + (newWindow ? " ; load " + word : "") : first && !remote ? Dropped : "";
    if (plat == "android" && remote) want = first ? Dropped : "";
    bool wantStopped = !local || newWindow;
    if (calls != want || stopped != wantStopped) { red++; Console.WriteLine("RED wanted: " + want + " / " + wantStopped); }
}

foreach (var h in hosts)
{
    var element = h.has ? new Microsoft.Maui.Controls.WebView { ClassId = h.id } : null;
    foreach (bool main in new[] { true, false })
    {
        bool first = true;
        var client = new Spixi.Platforms.Android.Renderers.SpixiWebViewClient(new Spixi.Platforms.Android.Renderers.SpixiWebviewRenderer2 { Element = element });
        foreach (string w in words)
        {
            T.calls.Clear();
            // the platform calls the request form, through the base type
            bool stop = ((Android.Webkit.WebViewClient)client).ShouldOverrideUrlLoading(new Android.Webkit.WebView(), new Android.Webkit.Req { Url = new Android.Webkit.Uri { S = w }, IsForMainFrame = main });
            check("android", h.name, main ? "main page" : "case 2", w, main, false, stop, first);
            if (T.calls.Contains(Dropped)) first = false;
        }
    }
    foreach (var type in new[] { WKNavigationType.Other, WKNavigationType.LinkActivated })
    foreach (var (from, target, source) in new (string, bool?, bool?)[] { ("main page", true, true), ("case 2", false, false), ("case 3", true, false), ("case 4", false, true), ("case 5", null, true), ("case 6", true, null) })
    {
        bool first = true;
        var web = new WKWebView();
        var nav = new Spixi.Platforms.iOS.SecureNavigationDelegate(new Spixi.Platforms.iOS.iOSWebViewHandler { VirtualView = element });
        foreach (string w in words)
        {
            T.calls.Clear();
            int answers = 0; bool stop = false;
            var act = new WKNavigationAction { NavigationType = type, TargetFrame = target == null ? null : new WKFrameInfo { MainFrame = target.Value }, SourceFrame = source == null ? null : new WKFrameInfo { MainFrame = source.Value } };
            act.Request.Url = new Foundation.NSUrl { AbsoluteString = w };
            nav.DecidePolicy(web, act, p => { answers++; stop = p == WKNavigationActionPolicy.Cancel; });
            if (answers != 1) { red++; Console.WriteLine("RED answers " + answers); }
            check(type == WKNavigationType.Other ? "apple" : "apple link", h.name, from, w, from == "main page", target == null, stop, first);
            if (T.calls.Contains(Dropped)) first = false;
        }
    }
}
Console.WriteLine($"BRIDGE rows={rows} red={red}");
return red == 0 ? 0 : 1;
