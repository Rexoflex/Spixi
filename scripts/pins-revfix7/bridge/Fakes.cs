// Stand-ins for the platform and MAUI types that the two real classes name (SpixiWebViewClient, SecureNavigationDelegate), with the behaviour that
// the platform sources give them:
//   Android (AOSP WebViewClient): the default of shouldOverrideUrlLoading(view, request) hands request.getUrl().toString() to the address form.
//   Apple (MAUI 10.0.71 MauiWebViewNavigationDelegate): DecidePolicy raises Navigating with the address; with no target frame it loads the request
//   itself when nobody cancelled, and always cancels the navigation. With no MAUI view it cancels and raises nothing.
// Every Navigating event is answered as MiniAppPage.onNavigating does: only a local file is not cancelled.
using System;
using System.Collections.Generic;

public static class T
{
    public static List<string> calls = new();
    public static bool raise(string? url) { calls.Add("event " + url); return url?.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase) != true; }
}
namespace IXICore.Meta { public static class Logging { public static void warn(string s) => T.calls.Add("warn " + s); public static void info(string s) { } public static void error(string s, params object?[] a) => T.calls.Add("error " + s); } }
namespace SPIXI
{
    public enum ColdMark { Page, PageEnd } public static class P1Perf { public static void cold(ColdMark m) { } }   // the code of BASE calls it
    public static class Utils { public static bool IsAllowedURL(string u) => u.StartsWith("file:"); public static void openExternal(string u) => T.calls.Add("external"); }
    public static class ImgurlFlags { public static bool MediaOrigin = true; }
    public static class MediaGrants { public const string Host = "https://media.invalid/", ContentType = "image/jpeg"; public static Dictionary<string, string> Headers = new(); public static bool tryServe(object o, string u, out byte[] b) { b = Array.Empty<byte>(); return false; } }
}
namespace Microsoft.Maui.ApplicationModel { public static class MainThread { public static void BeginInvokeOnMainThread(Action a) => a(); } }
namespace Microsoft.Maui.Controls
{
    public enum WebNavigationEvent { NewPage } public enum WebNavigationResult { Success }
    public class WebView { public string? ClassId; }
    public class UrlWebViewSource { public string? Url; }
    public class WebNavigatingEventArgs { public string Url; public bool Cancel; public WebNavigatingEventArgs(WebNavigationEvent e, UrlWebViewSource s, string u) { Url = u; } }
    public class WebNavigatedEventArgs { public WebNavigatedEventArgs(WebNavigationEvent e, UrlWebViewSource s, string u, WebNavigationResult r) { } }
}
// ── Android ──
namespace Android.Runtime { public enum JniHandleOwnership { None } }
namespace Android.Graphics { public class Bitmap { } }
namespace Android.Webkit
{
    public class Uri { public string S = ""; public override string ToString() => S; }
    public interface IWebResourceRequest { Uri? Url { get; } bool IsForMainFrame { get; } string? Method { get; } }
    public class Req : IWebResourceRequest { public Uri? Url { get; set; } public bool IsForMainFrame { get; set; } public string? Method => "GET"; }
    public class WebResourceResponse { public WebResourceResponse(string m, string e, System.IO.Stream? s) { } public WebResourceResponse(string m, string e, int c, string r, IDictionary<string, string> h, System.IO.Stream s) { } }
    public class WebView { }
    public class WebViewClient : IDisposable
    {
        public WebViewClient() { } public WebViewClient(IntPtr p, Android.Runtime.JniHandleOwnership t) { }
        public virtual bool ShouldOverrideUrlLoading(WebView? view, string? url) => false;
        public virtual bool ShouldOverrideUrlLoading(WebView? view, IWebResourceRequest? request) => ShouldOverrideUrlLoading(view, request!.Url!.ToString());
        public virtual WebResourceResponse? ShouldInterceptRequest(WebView? view, IWebResourceRequest? request) => null;
        public virtual void OnPageStarted(WebView? view, string? url, Android.Graphics.Bitmap? favicon) { } public virtual void OnPageFinished(WebView? view, string? url) { }
        public void Dispose() => Dispose(true); protected virtual void Dispose(bool d) { }
    }
}
namespace Spixi.Platforms.Android.Renderers
{
    public class Controller { public void SendNavigating(Microsoft.Maui.Controls.WebNavigatingEventArgs a) => a.Cancel = T.raise(a.Url); public void SendNavigated(Microsoft.Maui.Controls.WebNavigatedEventArgs a) { } }
    public class SpixiWebviewRenderer2 { public Microsoft.Maui.Controls.WebView? Element; public Controller? ElementController => Element == null ? null : new(); public void UpdateCanGoBackForward() { } }
}
// ── iPhone and Mac ──
namespace ObjCRuntime { public class Selector { public Selector(string s) { } } }
namespace Foundation { public class NSObject { public bool RespondsToSelector(ObjCRuntime.Selector s) => true; } public class NSUrl { public string? AbsoluteString; public override string ToString() => AbsoluteString ?? ""; } public class NSUrlRequest { public NSUrl? Url; } }
namespace WebKit
{
    public interface IWKUIDelegate { }
    public enum WKNavigationActionPolicy { Cancel, Allow } public enum WKNavigationType { LinkActivated, Other }
    public class WKFrameInfo { public bool MainFrame; }
    public class WKNavigationAction { public Foundation.NSUrlRequest Request = new(); public WKFrameInfo? TargetFrame, SourceFrame; public WKNavigationType NavigationType = WKNavigationType.Other; }
    public class WKWebView { public IWKUIDelegate? UIDelegate; public void LoadRequest(Foundation.NSUrlRequest r) => T.calls.Add("load " + r.Url); public void EvaluateJavaScript(string s, object? o) { } }
}
namespace Microsoft.Maui.Handlers { public class WebViewHandler { public Microsoft.Maui.Controls.WebView? VirtualView; } }
namespace Microsoft.Maui.Platform
{
    using WebKit;
    public class MauiWebViewNavigationDelegate
    {
        readonly Microsoft.Maui.Handlers.WebViewHandler handler;
        public MauiWebViewNavigationDelegate(Microsoft.Maui.Handlers.WebViewHandler h) { handler = h; }
        public virtual void DecidePolicy(WKWebView webView, WKNavigationAction action, Action<WKNavigationActionPolicy> decide)
        {
            if (handler.VirtualView == null) { decide(WKNavigationActionPolicy.Cancel); return; }
            bool cancel = T.raise(action.Request.Url!.ToString());
            if (action.TargetFrame == null) { if (!cancel) webView.LoadRequest(action.Request); decide(WKNavigationActionPolicy.Cancel); }
            else decide(cancel ? WKNavigationActionPolicy.Cancel : WKNavigationActionPolicy.Allow);
        }
    }
}
namespace Spixi.Platforms.iOS
{
    class MediaCaptureUIDelegate : Foundation.NSObject, WebKit.IWKUIDelegate { }
    class iOSWebViewHandler : Microsoft.Maui.Handlers.WebViewHandler
    {
        readonly MediaCaptureUIDelegate ui = new(); internal WebKit.IWKUIDelegate EnsureUiDelegate() => ui;
        internal bool isTrustedHost() => VirtualView != null && VirtualView.ClassId != "miniapp"; internal bool isMiniAppHost() => VirtualView != null && VirtualView.ClassId == "miniapp";
    }
}
