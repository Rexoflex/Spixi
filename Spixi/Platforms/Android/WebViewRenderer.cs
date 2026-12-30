using SPIXI;
using System.Text.RegularExpressions;
using System.ComponentModel;
using System.Net;
using Android.Content;
using Android.Webkit;
using Microsoft.Maui.Controls.Internals;
using Microsoft.Maui.Controls.Platform;
using Microsoft.Maui.Controls.PlatformConfiguration.AndroidSpecific;
using AWebView = Android.Webkit.WebView;
using MixedContentHandling = Android.Webkit.MixedContentHandling;
using Microsoft.Maui.Controls.Compatibility.Platform.Android;
using Microsoft.Maui.Platform;
using Android.Annotation;
using IXICore.Meta;
using Android.Views.InputMethods;
using AndroidX.Core.View.InputMethod;
using Android.OS;
using AInputMethods = Android.Views.InputMethods;
using Android.Runtime;
using Microsoft.Maui.Controls;
using Microsoft.Maui;
using System.Collections.Generic;
using System.Threading.Tasks;
using System;
using System.Linq;
using Microsoft.Maui.Graphics;

namespace Spixi.Platforms.Android.Renderers;

public class SpixiWebChromeClient : WebChromeClient
{
    WebNavigationResult _navigationResult = WebNavigationResult.Success;
    SpixiWebviewRenderer2 _renderer;
    // Activity activity;

    public SpixiWebChromeClient(SpixiWebviewRenderer2 renderer)//, Activity context)
    {
        if (renderer == null)
            throw new ArgumentNullException("renderer");
        _renderer = renderer;
        //activity = context;
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing)
            _renderer = null;

    }
    /* Capture for the QR scan page only. One pure rule decides, SPIXI.S16SecRules.captureRefusal: VIDEO capture only,
     * only for the WebView that ScanPage marked and registered in C# (a host that cannot be identified, and the mini
     * app, are not trusted), never from an http(s) origin. The marker and not the document: on Android the WebView.Url
     * of every page is "about:blank" (LoadDataWithBaseURL), and a file name proves nothing. Everything else is denied,
     * and a throw denies too. The log has the fixed reason word only. */
    [TargetApi(Value = 21)]
    public override void OnPermissionRequest(PermissionRequest? request)
    {
        if (request == null)
        {
            return;
        }
        string? refusal;
        try
        {
            var element = _renderer?.Element;
            refusal = SPIXI.S16SecRules.captureRefusal(element != null, element?.ClassId, request.GetResources(), request.Origin?.Scheme, element != null && SPIXI.ScanPage.isScanWebView(element));
        }
        catch (Exception)
        {
            refusal = "gate-error";
        }
        try
        {
            if (refusal == null)
            {
                request.Grant(new string[] { PermissionRequest.ResourceVideoCapture });
                return;
            }
            IXICore.Meta.Logging.warn("WebView capture DENIED reason=" + refusal);
            request.Deny();
        }
        catch (Exception)
        {
            try { request.Deny(); } catch (Exception) { }
        }
    }

#if SPIXI_DEV_COEXIST
    /* The console of OUR pages goes to the app log under a fixed [WEBVIEW] tag, with the level and the source line.
     * Only in a build with SPIXI_DEV_COEXIST: the Debug configuration, and a Release build that sets
     * -p:SpixiDevCoexist=true (Spixi.csproj). A store build has no such override.
     * This renderer serves EVERY WebView. The console of a mini app is NOT forwarded: third-party code must not write
     * lines into the app's log. The host test fails closed (a WebView that cannot be identified is not forwarded),
     * and the message goes through Utils.logSafe (no line break, no address) and a cap of 400 characters. */
    public override bool OnConsoleMessage(ConsoleMessage? consoleMessage)
    {
        try
        {
            var element = _renderer?.Element;
            bool ourHost = element != null && element.ClassId != "miniapp";
            if (consoleMessage != null && ourHost)
            {
                // logSafe with no clamp (line breaks out, long tokens redacted), then the cap of 400 with its "…"
                // mark, so that the line still says that it was cut.
                string msg = SPIXI.Utils.logSafe(consoleMessage.Message() ?? "", 0);
                if (msg.Length > 400) msg = msg.Substring(0, 400) + "…";
                // A media URL carries its grant token: the source of such a line is logged as one fixed word.
                string source = consoleMessage.SourceId() ?? "";
                if (source.StartsWith(MediaGrants.Host, StringComparison.OrdinalIgnoreCase)) source = "media";
                IXICore.Meta.Logging.info("[WEBVIEW] " + consoleMessage.InvokeMessageLevel() + " " + msg
                    + " (" + source + ":" + consoleMessage.LineNumber() + ")");
            }
        }
        catch (Exception) { }
        return base.OnConsoleMessage(consoleMessage);
    }
#endif
}

public class SpixiWebViewClient : WebViewClient
{
    WebNavigationResult _navigationResult = WebNavigationResult.Success;
    SpixiWebviewRenderer2 _renderer;

    public SpixiWebViewClient(SpixiWebviewRenderer2 renderer) //: base(renderer)
    {
        if (renderer == null)
            throw new ArgumentNullException("renderer");
        _renderer = renderer;
    }

    public SpixiWebViewClient(IntPtr javaReference, JniHandleOwnership transfer) : base(javaReference, transfer)
    {

    }

    public override WebResourceResponse? ShouldInterceptRequest(AWebView? view, IWebResourceRequest? request)
    {
        var url = request.Url?.ToString() ?? "";
        if (ImgurlFlags.MediaOrigin && url.StartsWith(MediaGrants.Host, StringComparison.OrdinalIgnoreCase))
        {
            return mediaResponse(request, url);
        }
        if (!Utils.IsAllowedURL(url))
        {
            // Block by returning an empty response
            return new WebResourceResponse("text/plain", "utf-8", null);
        }
        return base.ShouldInterceptRequest(view, request);
    }

    /* The media origin. With ImgurlFlags.MediaOrigin ON every request for the media host ends here, before the URL gate of
     * ShouldInterceptRequest and for every WebView (OFF: the URL gate blocks it as before). The answer is the bytes that
     * MediaGrants holds for THIS client's own MAUI WebView under exactly this URL, else a 404 with an empty body.
     * It never calls the base and never reaches the network; it reads no file (the bytes are C#'s own JPEG, held by the
     * grant). A mini app's WebView and a client with no renderer have no server, so they get the 404. Runs on a WebView IO
     * thread: a throw here would end the app, so any failure is the 404 too. No log line. */
    WebResourceResponse mediaResponse(IWebResourceRequest? request, string url)
    {
        var headers = new Dictionary<string, string>(MediaGrants.Headers);
        try
        {
            object? owner = _renderer?.Element;
            if (owner != null && request?.Method == "GET" && MediaGrants.tryServe(owner, url, out byte[] bytes))
                return new WebResourceResponse(MediaGrants.ContentType, null, 200, "OK", headers, new System.IO.MemoryStream(bytes, false));
        }
        catch (Exception) { }
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", headers, new System.IO.MemoryStream(Array.Empty<byte>(), false));
    }

    bool _refusedLogged;

    /* The mini app bridge listens to the main page only: SPIXI.MiniAppBridgeRules.refuse decides.
     * Everything else goes to the base method. */
    [System.Runtime.Versioning.SupportedOSPlatform("android24.0")]
    public override bool ShouldOverrideUrlLoading(AWebView? view, IWebResourceRequest? request)
    {
        bool miniApp = SPIXI.SafetyRules.isMiniAppMarker(_renderer?.Element?.ClassId);
        if (SPIXI.MiniAppBridgeRules.refuse(miniApp, request?.IsForMainFrame == true, request?.Url?.ToString()))
        {
            if (!_refusedLogged) Logging.warn(SPIXI.MiniAppBridgeRules.RefusedLine);
            _refusedLogged = true;
            return true;
        }
        return base.ShouldOverrideUrlLoading(view, request);
    }

    // Hackish solution to the Xamarin ERR_UNKNOWN_URL_SCHEME issue plaguing the latest releases
    // TODO: find a better way to handle the Navigating event without triggering a page load
    [Obsolete]
    public override bool ShouldOverrideUrlLoading(global::Android.Webkit.WebView view, string url)
    {
        var args = new WebNavigatingEventArgs(WebNavigationEvent.NewPage, new UrlWebViewSource { Url = url }, url);

        try
        {
            _renderer.ElementController.SendNavigating(args);
        }
        catch (Exception e)
        {
            Logging.error("Exception in should override url loading {0}", e);
        }

        if (args.Cancel)
        {
            return true;
        }
        return false;
    }

#if SPIXI_DEV_COEXIST
    // ★ coldstart1 (#1680): the Page mark = the first page start of the process (dev builds only); the base call first,
    // the mark holds no argument.
    public override void OnPageStarted(global::Android.Webkit.WebView? view, string? url, global::Android.Graphics.Bitmap? favicon)
    {
        base.OnPageStarted(view, url, favicon);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.Page);   // ★ coldstart1 (#1680)
    }
#endif

    public override void OnPageFinished(global::Android.Webkit.WebView view, string url)
    {
        SPIXI.P1Perf.cold(SPIXI.ColdMark.PageEnd);   // ★ coldstart1 (#1680)
        if (_renderer.Element == null)// || url == AssetBaseUrl)
        {
            base.OnPageFinished(view, url);

            return;
        }
        var source = new UrlWebViewSource { Url = url };
        var args = new WebNavigatedEventArgs(WebNavigationEvent.NewPage, source, url, _navigationResult);
        _renderer.ElementController.SendNavigated(args);
        _renderer.UpdateCanGoBackForward();

        base.OnPageFinished(view, url);
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (disposing
            && _renderer != null)
        {
            _renderer = null;
        }
    }
}

public class SpixiWebview(Context context) : AWebView(context), InputConnectionCompat.IOnCommitContentListener
{
    public bool OnCommitContent(InputContentInfoCompat inputContentInfo, int flags, Bundle? opts)
    {
        bool permission_requested = false;
        bool processed = false;

        // read and display inputContentInfo asynchronously
        if (Build.VERSION.SdkInt >= BuildVersionCodes.NMr1
            && (flags & InputConnectionCompat.InputContentGrantReadUriPermission) != 0)
        {
            try
            {
                inputContentInfo.RequestPermission();
                permission_requested = true;
            }
            catch (Exception)
            {
                return processed;
            }
        }

        if (inputContentInfo.LinkUri != null)
        {
            string url = inputContentInfo.LinkUri.ToString();

            /* The chat page. On a phone the conversation is an overlay of HomePage, and the last page of the
             * navigation stack is then HomePage: the overlay first, the navigation stack second. */
            Page p = SpixiContentPage.getTopOverlay() as SingleChatPage
                ?? App.Current.MainPage.Navigation.NavigationStack.Last();
            if (p != null && p.GetType() == typeof(SingleChatPage))
            {
                /* A GIF from the keyboard: LinkUri is the SHARE page of the GIF, and those have no subdomain
                 * (https://tenor.com/view/…, https://giphy.com/gifs/…). So the subdomain is OPTIONAL here:
                 * `([A-Za-z0-9-]+\.)*` must end at a literal dot, so "eviltenor.com" fails, and so does
                 * "tenor.com.evil.com/x" (after ".com" the pattern needs "/"). Utils.IsAllowedURL has its own,
                 * narrower pattern: it is the allowlist of what a WebView may LOAD, and it is not made wider
                 * for this. */
                string rx_pattern = @"^https://([A-Za-z0-9-]+\.)*(tenor|giphy)\.com/[A-Za-z0-9_/=%\?\-\.\&]+$";

                if (Regex.IsMatch(url, rx_pattern))
                {
                    ((SingleChatPage)p).onSend(url);
                    processed = true;
                }
            }
        }
        else
        {
            // Log WHAT the keyboard offered, so that a provider with a content URI only (no link) can be told
            // from a provider that is not handled.
            Logging.error("Error adding keyboard content, LinkUri is null (mime: {0}, content: {1})",
                inputContentInfo.Description?.GetMimeType(0) ?? "?", inputContentInfo.ContentUri != null ? "yes" : "no");
        }

        if (permission_requested)
        {
            inputContentInfo.ReleasePermission();
        }

        return processed;
    }

    public override IInputConnection OnCreateInputConnection(EditorInfo? outAttrs)
    {
        var inputConnection = base.OnCreateInputConnection(outAttrs);

        if (Build.VERSION.SdkInt >= BuildVersionCodes.O)
        {
            outAttrs.ImeOptions |= AInputMethods.ImeFlags.NoPersonalizedLearning;
        }

        if (inputConnection != null)
        {
            EditorInfoCompat.SetContentMimeTypes(outAttrs, new string[] { "image/gif" });
            inputConnection = InputConnectionCompat.CreateWrapper(inputConnection, outAttrs, this);
        }

        return inputConnection;
    }
}

public class SpixiWebviewRenderer2 : ViewRenderer<Microsoft.Maui.Controls.WebView, SpixiWebview>, IWebViewDelegate
{
    public const string AssetBaseUrl = "file:///android_asset/";

    WebNavigationEvent _eventState;
    SpixiWebViewClient _webViewClient;
    SpixiWebChromeClient _webChromeClient;
    bool _isDisposed = false;
    protected internal IWebViewController ElementController => Element;
    protected internal bool IgnoreSourceChanges { get; set; }
    protected internal string UrlCanceled { get; set; }

    public SpixiWebviewRenderer2(Context context) : base(context)
    {
        PhoneFont.warm();
        AutoPackage = false;
    }

    public void LoadHtml(string html, string baseUrl)
    {
        html = PhoneFont.page(html, Element?.ClassId);
        _eventState = WebNavigationEvent.NewPage;
        SPIXI.P1Perf.cold(SPIXI.ColdMark.NavIn);   // ★ coldstart1 (#1680)
        Control.LoadDataWithBaseURL(baseUrl ?? AssetBaseUrl, html, "text/html", "UTF-8", null);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.NavOut);   // ★ coldstart1 (#1680)
    }

    public void LoadUrl(string url)
    {
        LoadUrl(url, true);
    }

    void LoadUrl(string url, bool fireNavigatingCanceled)
    {
        if (!fireNavigatingCanceled || !SendNavigatingCanceled(url))
        {
            _eventState = WebNavigationEvent.NewPage;
            /*if (url != null && !url.StartsWith('/') && !Uri.IsWellFormedUriString(url, UriKind.Absolute))
            {
                // URLs like "index.html" can't possibly load, so try "file:///android_asset/index.html"
                url = AssetBaseUrl + url;
            }*/
            Control.LoadUrl(url);
        }
    }

    protected internal bool SendNavigatingCanceled(string url)
    {
        if (Element == null || string.IsNullOrWhiteSpace(url))
            return true;

        if (url == AssetBaseUrl)
            return false;

        var args = new WebNavigatingEventArgs(_eventState, new UrlWebViewSource { Url = url }, url);
        SyncNativeCookies(url);
        ElementController.SendNavigating(args);
        UpdateCanGoBackForward();
        UrlCanceled = args.Cancel ? null : url;
        return args.Cancel;
    }

    protected override void Dispose(bool disposing)
    {
        if (_isDisposed)
            return;

        _isDisposed = true;
        if (disposing)
        {
            try
            {
                if (Element != null)
                    MediaGrants.serverDown(Element);   // the renderer is gone: its WebView serves no picture any more
                if (Control != null)
                {
                    Control.StopLoading();
                    Control.ClearHistory();
                    Control.ClearCache(true);
                    Control.RemoveAllViews();
                    Control.Destroy();
                }

                _webViewClient?.Dispose();
                _webChromeClient?.Dispose();
                _webViewClient = null;
                _webChromeClient = null;

                if (ElementController != null)
                {
                    ElementController.EvalRequested -= OnEvalRequested;
                    ElementController.EvaluateJavaScriptRequested -= OnEvaluateJavaScriptRequested;
                    ElementController.GoBackRequested -= OnGoBackRequested;
                    ElementController.GoForwardRequested -= OnGoForwardRequested;
                    ElementController.ReloadRequested -= OnReloadRequested;
                }
            }
            catch (Exception ex)
            {
                Logging.error("Error during WebView Dispose: " + ex.ToString());
            }
        }

        base.Dispose(disposing);
    }

    [PortHandler]
    protected virtual SpixiWebViewClient GetWebViewClient()
    {
        return new SpixiWebViewClient(this);
    }

    [PortHandler]
    protected virtual SpixiWebChromeClient GetFormsWebChromeClient()
    {
        return new SpixiWebChromeClient(this);
    }

    protected override Size MinimumSize()
    {
        return new Size(Context.ToPixels(40), Context.ToPixels(40));
    }

    [PortHandler]
    protected override SpixiWebview CreateNativeControl()
    {
        SPIXI.P1Perf.cold(SPIXI.ColdMark.WvIn);   // ★ coldstart1 (#1680)
        var webView = new SpixiWebview(Context);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.WvNew);   // ★ coldstart1 (#1680)
        webView.Settings.SetSupportMultipleWindows(true);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.WvOut);   // ★ coldstart1 (#1680)
        return webView;
    }

    internal WebNavigationEvent GetCurrentWebNavigationEvent()
    {
        return _eventState;
    }

    protected override void OnElementChanged(ElementChangedEventArgs<Microsoft.Maui.Controls.WebView> e)
    {
        base.OnElementChanged(e);

        if (Control == null)
        {
            var webView = CreateNativeControl();
#pragma warning disable 618 // This can probably be replaced with LinearLayout(LayoutParams.MatchParent, LayoutParams.MatchParent); just need to test that theory
#pragma warning disable CA1416, CA1422 // Validate platform compatibility
            webView.LayoutParameters = new global::Android.Widget.AbsoluteLayout.LayoutParams(LayoutParams.MatchParent, LayoutParams.MatchParent, 0, 0);
#pragma warning restore CA1416, CA1422 // Validate platform compatibility
#pragma warning restore 618

            /* The WebView is transparent, so that a frame that is not composed yet shows the surface colour of
             * the page (the MAUI BackgroundColor, set at loadPage and at a theme change) and not the engine's
             * WHITE base layer. A mini app keeps the white base: third-party pages assume a white default. */
            if ((e.NewElement ?? Element)?.ClassId != "miniapp")
                webView.SetBackgroundColor(global::Android.Graphics.Color.Transparent);

            _webViewClient = GetWebViewClient();
            webView.SetWebViewClient(_webViewClient);

            _webChromeClient = GetFormsWebChromeClient();
            webView.SetWebChromeClient(_webChromeClient);
            webView.Settings.JavaScriptEnabled = true;
            webView.Settings.AllowFileAccess = true;
            webView.Settings.AllowFileAccessFromFileURLs = true;
            webView.Settings.MediaPlaybackRequiresUserGesture = false;

            if (Build.VERSION.SdkInt >= BuildVersionCodes.R)
            {
                webView.Settings.SetAppCacheEnabled(false);
            }

            webView.Settings.CacheMode = CacheModes.NoCache;
            webView.Settings.DatabaseEnabled = false;   // WebSQL — deprecated, unused, stays off
            /* DOM storage is ON for our pages: they keep the spixi.* keys in localStorage (drafts, pins, chat
             * preferences …), and the Android WebView has it OFF by default. Our pages load from one base
             * URL, so they are one origin. It stays OFF for the mini-app WebView (ClassId="miniapp"):
             * third-party code in the same storage could read and write those keys, and a draft is the
             * user's own unsent text. A mini app keeps its data through the storage commands of its bridge. */
            webView.Settings.DomStorageEnabled = (e.NewElement ?? Element)?.ClassId != "miniapp";

            webView.FocusChange += (sender, args) =>
            {
                if (args.HasFocus)
                {
                    webView.RequestFocus();
                }
            };

            SetNativeControl(webView);
        }

        if (e.OldElement != null)
        {
            MediaGrants.serverDown(e.OldElement);
            var oldElementController = e.OldElement as IWebViewController;
            oldElementController.EvalRequested -= OnEvalRequested;
            oldElementController.EvaluateJavaScriptRequested -= OnEvaluateJavaScriptRequested;
            oldElementController.GoBackRequested -= OnGoBackRequested;
            oldElementController.GoForwardRequested -= OnGoForwardRequested;
            oldElementController.ReloadRequested -= OnReloadRequested;
        }

        if (e.NewElement != null)
        {
            var newElementController = e.NewElement as IWebViewController;
            newElementController.EvalRequested += OnEvalRequested;
            newElementController.EvaluateJavaScriptRequested += OnEvaluateJavaScriptRequested;
            newElementController.GoBackRequested += OnGoBackRequested;
            newElementController.GoForwardRequested += OnGoForwardRequested;
            newElementController.ReloadRequested += OnReloadRequested;

            UpdateMixedContentMode();
            UpdateEnableZoomControls();
            UpdateDisplayZoomControls();

            /* The media origin: this renderer's client answers the media URLs for this element from here on (the client is
             * set above, before the first load). Never for a mini app, never with the switch OFF (MediaGrants.hostOk). */
            if (MediaGrants.hostOk(e.NewElement.ClassId))
                MediaGrants.serverUp(e.NewElement);
        }

        Load();
    }

    protected override void OnElementPropertyChanged(object sender, PropertyChangedEventArgs e)
    {
        base.OnElementPropertyChanged(sender, e);

        switch (e.PropertyName)
        {
            case "Source":
                Load();
                break;
            case "MixedContentMode":
                UpdateMixedContentMode();
                break;
            case "EnableZoomControls":
                UpdateEnableZoomControls();
                break;
            case "DisplayZoomControls":
                UpdateDisplayZoomControls();
                break;
        }
    }

    [PortHandler]
    HashSet<string> _loadedCookies = new HashSet<string>();

    [PortHandler]
    Uri CreateUriForCookies(string url)
    {
        if (url == null)
            return null;

        Uri uri;

        if (url.Length > 2000)
            url = url.Substring(0, 2000);

        if (Uri.TryCreate(url, UriKind.Absolute, out uri))
        {
            if (String.IsNullOrWhiteSpace(uri.Host))
                return null;

            return uri;
        }

        return null;
    }

    [PortHandler]
    CookieCollection GetCookiesFromNativeStore(string url)
    {
        CookieContainer existingCookies = new CookieContainer();
        var cookieManager = CookieManager.Instance;
        var currentCookies = cookieManager.GetCookie(url);
        var uri = CreateUriForCookies(url);

        if (currentCookies != null)
        {
            foreach (var cookie in currentCookies.Split(';'))
                existingCookies.SetCookies(uri, cookie);
        }

        return existingCookies.GetCookies(uri);
    }

    [PortHandler]
    void InitialCookiePreloadIfNecessary(string url)
    {
        var myCookieJar = Element.Cookies;
        if (myCookieJar == null)
            return;

        var uri = CreateUriForCookies(url);
        if (uri == null)
            return;

        if (!_loadedCookies.Add(uri.Host))
            return;

        var cookies = myCookieJar.GetCookies(uri);

        if (cookies != null)
        {
            var existingCookies = GetCookiesFromNativeStore(url);
            foreach (Cookie cookie in existingCookies)
            {
                if (cookies[cookie.Name] == null)
                    myCookieJar.Add(cookie);
            }
        }
    }

    [PortHandler]
    internal void SyncNativeCookiesToElement(string url)
    {
        var myCookieJar = Element.Cookies;
        if (myCookieJar == null)
            return;

        var uri = CreateUriForCookies(url);
        if (uri == null)
            return;

        var cookies = myCookieJar.GetCookies(uri);
        var retrieveCurrentWebCookies = GetCookiesFromNativeStore(url);

        foreach (Cookie cookie in cookies)
        {
            var nativeCookie = retrieveCurrentWebCookies[cookie.Name];
            if (nativeCookie == null)
                cookie.Expired = true;
            else
                cookie.Value = nativeCookie.Value;
        }

        SyncNativeCookies(url);
    }

    [PortHandler]
    void SyncNativeCookies(string url)
    {
        var uri = CreateUriForCookies(url);
        if (uri == null)
            return;

        var myCookieJar = Element.Cookies;
        if (myCookieJar == null)
            return;

        InitialCookiePreloadIfNecessary(url);
        var cookies = myCookieJar.GetCookies(uri);
        if (cookies == null)
            return;

        var retrieveCurrentWebCookies = GetCookiesFromNativeStore(url);

        var cookieManager = CookieManager.Instance;
        cookieManager.SetAcceptCookie(true);
        for (var i = 0; i < cookies.Count; i++)
        {
            var cookie = cookies[i];
            var cookieString = cookie.ToString();
            cookieManager.SetCookie(cookie.Domain, cookieString);
        }

        foreach (Cookie cookie in retrieveCurrentWebCookies)
        {
            if (cookies[cookie.Name] != null)
                continue;

            var cookieString = $"{cookie.Name}=; max-age=0;expires=Sun, 31 Dec 2017 00:00:00 UTC";
            cookieManager.SetCookie(cookie.Domain, cookieString);
        }
    }

    void Load()
    {
        if (IgnoreSourceChanges)
            return;

        Element.Source?.Load(this);

        UpdateCanGoBackForward();
    }

    void OnEvalRequested(object sender, EvalRequested eventArg)
    {
        LoadUrl("javascript:" + eventArg.Script, false);
    }

    Task<string> OnEvaluateJavaScriptRequested(string script)
    {
        var jsr = new JavascriptResult();

        Control.EvaluateJavascript(script, jsr);

        return jsr.JsResult;
    }

    void OnGoBackRequested(object sender, EventArgs eventArgs)
    {
        if (Control.CanGoBack())
        {
            _eventState = WebNavigationEvent.Back;
            Control.GoBack();
        }

        UpdateCanGoBackForward();
    }

    void OnGoForwardRequested(object sender, EventArgs eventArgs)
    {
        if (Control.CanGoForward())
        {
            _eventState = WebNavigationEvent.Forward;
            Control.GoForward();
        }

        UpdateCanGoBackForward();
    }

    void OnReloadRequested(object sender, EventArgs eventArgs)
    {
        SyncNativeCookies(Control.Url?.ToString());
        _eventState = WebNavigationEvent.Refresh;
        Control.Reload();
    }

    [PortHandler]
    protected internal void UpdateCanGoBackForward()
    {
        if (Element == null || Control == null)
            return;
        ElementController.CanGoBack = Control.CanGoBack();
        ElementController.CanGoForward = Control.CanGoForward();
    }

    [PortHandler]
    void UpdateMixedContentMode()
    {
        if (Control != null)
        {
            Control.Settings.MixedContentMode = (MixedContentHandling)Element.OnThisPlatform().MixedContentMode();
        }
    }

    [PortHandler]
    void UpdateEnableZoomControls()
    {
        var value = Element.OnThisPlatform().ZoomControlsEnabled();
        Control.Settings.SetSupportZoom(value);
        Control.Settings.BuiltInZoomControls = value;
    }

    [PortHandler]
    void UpdateDisplayZoomControls()
    {
        Control.Settings.DisplayZoomControls = Element.OnThisPlatform().ZoomControlsDisplayed();
    }

    class JavascriptResult : Java.Lang.Object, IValueCallback
    {
        TaskCompletionSource<string> source;
        public Task<string> JsResult { get { return source.Task; } }

        public JavascriptResult()
        {
            source = new TaskCompletionSource<string>();
        }

        public void OnReceiveValue(Java.Lang.Object result)
        {
            string json = ((Java.Lang.String)result).ToString();
            source.SetResult(json);
        }
    }
}
