// revfix7 (packet P167) — EXECUTED: the REAL Spixi/Utils/MiniAppBridgeRules.cs. The expected values are written out per row. NOT executed here
// (platform-bound): the two callers, WebViewRenderer.cs (Android) and iOSWebViewHandler.cs (iPhone, Mac) — run over stand-ins by
// scripts/pins-revfix7/bridge-run.mjs and held by the source pin scripts/pins-revfix7/a-cs.mjs.
// DELIBERATE BREAKS (scripts/pins-revfix7/breaks.mjs): r1 `!fromMainPage &&` dropped → main_page_is_heard · r2 `miniApp &&` dropped →
// other_web_views_are_not_asked · r3 the whole rule false → only_a_local_file_goes_on · r4 "file:" → "file" → only_a_local_file_goes_on
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MiniAppBridgeTests
{
    static readonly string?[] Words =
    {
        "ixian:onload:0.5", "ixian:back", "ixian:data1", "ixian:protocolDataa=b", "ixian:getStorageDatakey", "ixian:setStorageDatakey=eA==", "ixian:action{}",
        "ixian:appAccept:a:b", "xa:e30=", "IXIAN:back", "https://example.org/", "about:blank", "data:text/html,x", "blob:null/x", "filesystem:x", "files:x", " file:///x", "", null,
    };
    static readonly string[] Local = { "file:///data/user/0/app/index.html", "FILE:///x.html", "file:x" };

    [TestMethod]
    public void main_page_is_heard()
    {
        foreach (var w in Words) Assert.IsFalse(MiniAppBridgeRules.refuse(true, true, w), "word " + w);
        foreach (var f in Local) Assert.IsFalse(MiniAppBridgeRules.refuse(true, true, f), "file " + f);
    }

    [TestMethod]
    public void only_a_local_file_goes_on()
    {
        foreach (var w in Words) Assert.IsTrue(MiniAppBridgeRules.refuse(true, false, w), "word " + w);
        foreach (var f in Local) Assert.IsFalse(MiniAppBridgeRules.refuse(true, false, f), "file " + f);
    }

    [TestMethod]
    public void other_web_views_are_not_asked()
    {
        foreach (var main in new[] { true, false })
        {
            foreach (var w in Words) Assert.IsFalse(MiniAppBridgeRules.refuse(false, main, w), "word " + w);
            foreach (var f in Local) Assert.IsFalse(MiniAppBridgeRules.refuse(false, main, f), "file " + f);
        }
    }

    /* MiniAppPage decodes the address before it reads it. */
    [TestMethod]
    public void a_local_file_stays_a_local_file()
    {
        foreach (var f in new[] { "file:///x", "file:///a%20b.html", "FILE:///x%23y.html", "file:%41" })
        {
            Assert.IsFalse(MiniAppBridgeRules.refuse(true, false, f), f);
            string read = System.Web.HttpUtility.UrlDecode(f);
            Assert.IsTrue(read.StartsWith("file:", System.StringComparison.OrdinalIgnoreCase), read);
        }
    }

    [TestMethod]
    public void the_log_line_is_fixed_words()
    {
        Assert.AreEqual("MiniAppPage: a navigation was dropped (the bridge listens to the main page only)", MiniAppBridgeRules.RefusedLine);
    }
}
