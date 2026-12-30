using System;
using System.Runtime.InteropServices;
using Foundation;                        // NSObject and [Export], for MediaCaptureUIDelegate
using Microsoft.Maui.ApplicationModel;   // MainThread
using Microsoft.Maui.Handlers;
using Microsoft.Maui.Platform;
using UIKit;
using WebKit;

namespace Spixi.Platforms.iOS
{
    class SecureNavigationDelegate : MauiWebViewNavigationDelegate
    {
        readonly iOSWebViewHandler? _owner;   // the handler: its trust tests, and its rooted UIDelegate for the re-assert
        bool _udProbed;                       // one-shot per WebView
        int _reassertLogged;                  // only the first re-asserts are logged
        bool _refusedLogged;

        public SecureNavigationDelegate(WebViewHandler handler) : base(handler)
        {
            _owner = handler as iOSWebViewHandler;
        }

        /* A diagnostic line into the page console, for OUR pages only. This handler also serves the mini-app WebView
         * (MauiProgram.cs registers it for every WebView), whose page is third-party code: our internal state does not
         * go into that console. Fail closed: a host that cannot be identified gets nothing. Each caller also writes
         * its line to ixian.log. */
        void forwardToConsole(WKWebView webView, string msg)
        {
            if (_owner == null || !_owner.isTrustedHost())
            {
                return;
            }
            try { webView?.EvaluateJavaScript("try{console.error('" + msg + "')}catch(e){}", null); } catch { }
        }

        public override void DecidePolicy(WKWebView webView, WKNavigationAction navigationAction, Action<WKNavigationActionPolicy> decisionHandler)
        {
            // A managed exception that leaves this WebKit callback ends the process: catch, log, fail closed (Cancel).
            // WebKit also raises a native exception when a decision handler runs two times, and no managed catch stops
            // that: `decide` delivers one decision only (the base can have decided before it threw).
            bool decided = false;
            Action<WKNavigationActionPolicy> decide = policy => { if (decided) return; decided = true; decisionHandler(policy); };
            try
            {
                var url = navigationAction.Request.Url?.AbsoluteString ?? "";

                /* MAUI can replace the UIDelegate after ConnectHandler, and with another delegate WebKit asks with its
                 * own camera prompt at each scan. So ours is put back at EVERY navigation; the first one is the
                 * main-frame file:// load, which comes before any script of the page. The log words are fixed
                 * ("load" / "ixian:*"): never put a raw URL into the script text. */
                if (_owner != null && !(webView.UIDelegate is MediaCaptureUIDelegate))
                {
                    webView.UIDelegate = _owner.EnsureUiDelegate();
                    if (_reassertLogged < 2)
                    {
                        _reassertLogged++;
                        var rm = "[cam-perm] reasserted at nav " + (url.StartsWith("ixian:", StringComparison.OrdinalIgnoreCase) ? "ixian:*" : "load");
                        forwardToConsole(webView, rm);
                        try { IXICore.Meta.Logging.info(rm); } catch { }
                    }
                }

                /* One time per WebView, at the first bridge navigation: log which UIDelegate is set and whether it
                 * answers the capture selector, and put ours back if it is another one. A diagnostic of the camera
                 * permission path. */
                if (!_udProbed && url.StartsWith("ixian:", StringComparison.OrdinalIgnoreCase))
                {
                    _udProbed = true;
                    try
                    {
                        var ud = webView.UIDelegate;
                        var udName = ud == null ? "NULL" : ud.GetType().Name;
                        bool responds = false;
                        try { responds = (ud as NSObject)?.RespondsToSelector(new ObjCRuntime.Selector("webView:requestMediaCapturePermissionForOrigin:initiatedByFrame:type:decisionHandler:")) ?? false; } catch { }
                        bool reasserted = false;
                        if (!(ud is MediaCaptureUIDelegate) && _owner != null)
                        {
                            webView.UIDelegate = _owner.EnsureUiDelegate();
                            reasserted = true;
                        }
                        var msg = "[cam-perm] probe uiDelegate=" + udName + " respondsToSelector=" + responds + (reasserted ? " REASSERTED" : "");
                        forwardToConsole(webView, msg);
                        try { IXICore.Meta.Logging.info(msg); } catch { }
                    }
                    catch { /* diagnostics must never break navigation */ }
                }

                if (url.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ||
                    url.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
                {
                    /* http and https never load in a WebView: the Cancel below is for every case. A link goes to the
                     * system browser only when all of these hold: the host is one of our pages (isTrustedHost: a mini
                     * app gets no hand-off), the main frame navigates itself (no subframe, no blank target), and the
                     * user tapped a link (LinkActivated: a redirect or a scripted change of the location gets no
                     * hand-off, so no request leaves the device without a tap). Fail closed: a host that cannot be
                     * identified is not trusted. */
                    bool trustedHost = _owner != null && _owner.isTrustedHost();
                    bool mainFrameOnly = navigationAction.TargetFrame?.MainFrame == true
                                         && navigationAction.SourceFrame?.MainFrame == true;
                    if (trustedHost && mainFrameOnly && navigationAction.NavigationType == WKNavigationType.LinkActivated)
                    {
                        var external = url;
                        MainThread.BeginInvokeOnMainThread(async () =>
                        {
                            // Through the one external-open gate (Utils.openExternal), as every other link: it parses
                            // the text one time and refuses a link that does not parse or that has userinfo. The log
                            // line has the scheme and the exception TYPE only, never the URL or ex.Message.
                            try { SPIXI.Utils.openExternal(external); }
                            catch (Exception oex) { IXICore.Meta.Logging.error("Browser handoff failed for a {0} link: {1}", verbLabel(external), oex.GetType().Name); }
                        });
                    }
                    decide(WKNavigationActionPolicy.Cancel);
                    return;
                }

                /* The mini app bridge listens to the main page only: SPIXI.MiniAppBridgeRules.refuse decides, before the base
                 * raises MAUI's Navigating event. */
                bool fromMainPage = navigationAction.TargetFrame?.MainFrame == true && navigationAction.SourceFrame?.MainFrame == true;
                if (SPIXI.MiniAppBridgeRules.refuse(_owner?.isMiniAppHost() == true, fromMainPage, url))
                {
                    decide(WKNavigationActionPolicy.Cancel);
                    if (!_refusedLogged) IXICore.Meta.Logging.warn(SPIXI.MiniAppBridgeRules.RefusedLine);
                    _refusedLogged = true;
                    return;
                }

                base.DecidePolicy(webView, navigationAction, decide);
            }
            catch (Exception ex)
            {
                /* The URL never reaches the log. base.DecidePolicy raises MAUI's Navigating event, so the
                 * onNavigating of every page runs inside the try above, and five bridge addresses carry a wallet
                 * password as plain text (ixian:unlock, create, restore, proceed, changepass). The line has the
                 * verb NAME (verbLabel) and the exception TYPE only. A handler must still never put a password
                 * into an exception: this file cannot enforce that. */
                try { IXICore.Meta.Logging.error("Exception occured in DecidePolicy for '{0}': {1}", verbLabel(navigationAction?.Request?.Url?.AbsoluteString), ex.GetType().Name); } catch { }
                if (!decided) { try { decide(WKNavigationActionPolicy.Cancel); } catch { } }   // through the one-shot: a decision is never delivered two times
            }
        }

        /* The one label of a navigation that a log line of this file may carry: the scheme, and for our own
         * bridge addresses the verb name up to and with the second ':'. A text outside ASCII letters, digits
         * and ':' is refused, so a password, a nickname, a host, a path or a query never gets into the label.
         * LaunchPage.logVerbName has a like rule (private to its page), but a weaker one: this rule is the
         * stricter of the two and must stay so. */
        internal static string verbLabel(string? url)
        {
            try
            {
                if (string.IsNullOrEmpty(url)) return "<none>";
                int colon = url.IndexOf(':');
                if (colon <= 0) return "<unrecognized>";
                string scheme = url.Substring(0, colon);
                if (scheme.Length > 16 || !isAsciiAlnum(scheme)) return "<unrecognized>";
                if (!scheme.Equals("ixian", StringComparison.Ordinal)) return scheme + ":";
                int sep = url.IndexOf(':', colon + 1);
                string name = sep >= 0 ? url.Substring(0, sep + 1) : url;
                /* A length bound too. Each password address has a second ':', so the cut above drops its
                 * payload; the bound is for an address with NO second colon, where the whole text would be
                 * the "name" and a payload of letters and digits would pass the alphabet test. The longest
                 * bridge verb is far shorter. */
                if (name.Length > 48) return "<unrecognized>";
                foreach (char c in name)
                {
                    // the verb name alphabet: our verbs are ASCII letters, digits and ':'
                    if (c != ':' && !isAsciiAlnum(c)) return "<unrecognized>";
                }
                return name;
            }
            catch (Exception)
            {
                return "<unrecognized>";   // a label must never break the line it labels
            }
        }

        static bool isAsciiAlnum(char c)
        {
            return (c >= '0' && c <= '9') || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
        }

        static bool isAsciiAlnum(string s)
        {
            if (s.Length == 0) return false;
            foreach (char c in s)
            {
                if (!isAsciiAlnum(c)) return false;
            }
            return true;
        }
    }

    /* The camera permission of the scan page. getUserMedia() in a WKWebView does not reach the system
     * permission sheet by itself: WebKit asks the WKUIDelegate, and with no delegate the request is DENIED.
     * This delegate refuses every request but the camera of the scan page (captureRefusal), then asks
     * AVFoundation for the real permission and gives the user's answer to WebKit.
     * It is an NSObject with a hand-written [Export] of WebKit's selector: an override in a [Model] subclass
     * was never called on a device. Each call writes a [cam-perm] line, so it shows whether WebKit asked us. */
    class MediaCaptureUIDelegate : NSObject, IWKUIDelegate
    {
        /* The handler that owns the WebView: the delegate asks it which kind of page it serves.
         * Null = a host that cannot be identified = not trusted (fail closed). */
        readonly iOSWebViewHandler? _owner;

        public MediaCaptureUIDelegate(iOSWebViewHandler? owner)
        {
            _owner = owner;
        }

        /* A [cam-perm] line into ixian.log, and into the page console for OUR pages only: this delegate is
         * also set on the mini-app WebView (fail closed: a host that cannot be identified gets nothing in
         * its console). */
        void forward(WKWebView webView, string msg)
        {
            if (_owner != null && _owner.isTrustedHost())
            {
                try { webView?.EvaluateJavaScript("try{console.error('[cam-perm] " + msg + "')}catch(e){}", null); } catch { }
            }
            try { IXICore.Meta.Logging.info("[cam-perm] " + msg); } catch { }
        }

        /* Who may get capture: the refusal comes first (captureRefusal), the grant last. All of these must hold:
         *   · the page is one of ours (isTrustedHost: not the mini-app WebView);
         *   · the type is Camera (nothing here captures audio in a WebView; a call captures natively), and
         *     the request comes from the main frame;
         *   · the WebView is the one that ScanPage registered, and its document is the scan page. Chat shows
         *     a peer's content in its own WebView and must never reach a camera: "one of our pages" is not enough. */
        [Export("webView:requestMediaCapturePermissionForOrigin:initiatedByFrame:type:decisionHandler:")]
        public void RequestMediaCapturePermission(
            WKWebView webView,
            WKSecurityOrigin origin,
            WKFrameInfo frame,
            WKMediaCaptureType type,
            Action<WKPermissionDecision> decisionHandler)
        {
            string? refusal = captureRefusal(webView, origin, frame, type);
            if (refusal != null)
            {
                forward(webView, "invoked type=" + type + " DENIED reason=" + refusal);
                decisionHandler(WKPermissionDecision.Deny);
                return;
            }

            // Only a camera request from the scan document reaches this line.
            var mediaType = AVFoundation.AVAuthorizationMediaType.Video;

            var status = AVFoundation.AVCaptureDevice.GetAuthorizationStatus(mediaType);
            forward(webView, "invoked type=" + type + " avf=" + status);
            if (status == AVFoundation.AVAuthorizationStatus.Authorized)
            {
                decisionHandler(WKPermissionDecision.Grant);
                return;
            }
            if (status == AVFoundation.AVAuthorizationStatus.Denied
                || status == AVFoundation.AVAuthorizationStatus.Restricted)
            {
                decisionHandler(WKPermissionDecision.Deny);   // shell renders its denied state + Settings hint
                return;
            }

            // NotDetermined → this is the call that actually shows the OS sheet (once, ever).
            AVFoundation.AVCaptureDevice.RequestAccessForMediaType(mediaType, granted =>
            {
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    forward(webView, "avf sheet answered granted=" + granted);
                    try { decisionHandler(granted ? WKPermissionDecision.Grant : WKPermissionDecision.Deny); }
                    catch (Exception ex) { IXICore.Meta.Logging.error("Media capture decision failed: {0}", ex); }
                });
            });
        }

        /* The tests in one place. Null = the request may go on to AVFoundation; else a FIXED refusal word,
         * never a URL, a host or a path (`forward` writes it into ixian.log and the page console). Each
         * branch refuses by default, and so does the catch. */
        string? captureRefusal(WKWebView webView, WKSecurityOrigin origin, WKFrameInfo frame, WKMediaCaptureType type)
        {
            try
            {
                if (_owner == null || !_owner.isTrustedHost()) return "untrusted-host";
                if (type != WKMediaCaptureType.Camera) return "capture-type";
                if (frame == null || !frame.MainFrame) return "subframe";

                /* The origin test is a blacklist on purpose. What WebKit reports for a file:// main frame is
                 * not known ("file", "", "null"), so only the two protocols that are always wrong here are
                 * refused: a REMOTE document never gets capture. The GATE still refuses the unknown case: this
                 * one test does not, and every other value goes on to isScanDocument, which fails closed on
                 * the document itself. Do not make this a whitelist without the answer of a device for that
                 * value. */
                string protocol = origin?.Protocol ?? "";
                if (protocol.Equals("http", StringComparison.OrdinalIgnoreCase)
                    || protocol.Equals("https", StringComparison.OrdinalIgnoreCase)) return "remote-origin";

                if (!SPIXI.ScanPage.isScanWebView(_owner.mediaOwner())) return "not-the-scan-page";   // the very WebView of the scan page, as on Android
                if (!isScanDocument(webView)) return "not-the-scan-document";
                return null;
            }
            catch (Exception)
            {
                return "gate-error";
            }
        }

        /* The one document that may open a camera: the QR scan page. ScanPage loads "scan.html", and
         * generatePage serves it from the user's html folder as "ll_scan.html"; the bare "scan.html" passes
         * too, for a source form of generatePage with no "ll_" prefix. A mini app cannot pass with an entry
         * page of that name: it fails the trust test first. */
        static bool isScanDocument(WKWebView webView)
        {
            try
            {
                string url = webView?.Url?.AbsoluteString ?? "";
                if (!url.StartsWith("file://", StringComparison.OrdinalIgnoreCase)) return false;
                int cut = url.IndexOfAny(new char[] { '?', '#' });
                if (cut >= 0) url = url.Substring(0, cut);
                int slash = url.LastIndexOf('/');
                string leaf = slash >= 0 ? url.Substring(slash + 1) : url;
                return leaf.Equals("ll_scan.html", StringComparison.OrdinalIgnoreCase)
                    || leaf.Equals("scan.html", StringComparison.OrdinalIgnoreCase);
            }
            catch (Exception)
            {
                return false;
            }
        }
    }

    public class iOSWebViewHandler : WebViewHandler
    {
        static bool _swizzled;

        /* The strong roots of the two delegates. WKWebView keeps its NavigationDelegate and UIDelegate as WEAK
         * references: with no root the GC can collect them, and WebKit then goes back to its default behaviour
         * with no sign. For the navigation delegate that matters for security: its loss takes away the Cancel
         * of http and https (remote content could load in the WebView). The handler lives as long as its
         * WebView. */
        SecureNavigationDelegate? _navigationDelegate;
        MediaCaptureUIDelegate? _uiDelegate;

        /* The UIDelegate for a re-assert: always the rooted one, never a fresh instance with no root. */
        internal IWKUIDelegate EnsureUiDelegate()
        {
            if (_uiDelegate == null) _uiDelegate = new MediaCaptureUIDelegate(this);
            return _uiDelegate;
        }

        /* The trust test of this handler. MauiProgram.cs registers the handler for every WebView, so it serves
         * our own pages AND the mini-app WebView (third-party code), which declares ClassId="miniapp" in
         * MiniAppPage.xaml; Android reads the same marker (WebViewRenderer.cs). This method reads it for a
         * PRIVILEGE (camera, browser hand-off, page console, media origin); isMiniAppHost reads it for the
         * storage and for the bridge rule of DecidePolicy. The marker is read off the MAUI view (ClassId is a
         * MAUI concept). Fail closed: no view or an unknown one = not trusted. */
        internal bool isTrustedHost()
        {
            try
            {
                var element = VirtualView as Microsoft.Maui.Controls.WebView;
                if (element == null) return false;
                return !string.Equals(element.ClassId, "miniapp", StringComparison.Ordinal);
            }
            catch (Exception)
            {
                return false;
            }
        }

        /* True only for a host that is PROVEN the mini-app WebView. It is not the negation of isTrustedHost,
         * on purpose: each guard fails to false. isTrustedHost gives a privilege, which an unknown host must
         * not get. This method takes the storage of our pages away, which an unknown host must not lose: it
         * could be one of our pages, and its spixi.* keys would be gone at the next start. A mini app cannot
         * remove the marker: our own XAML sets it. Limit: a WebView with no readable MAUI view keeps the
         * default store, and the mini-app bridge rule of DecidePolicy does not refuse it. */
        internal bool isMiniAppHost()
        {
            try
            {
                var element = VirtualView as Microsoft.Maui.Controls.WebView;
                if (element == null) return false;
                return string.Equals(element.ClassId, "miniapp", StringComparison.Ordinal);
            }
            catch (Exception)
            {
                return false;
            }
        }

        /* The media origin: set only while the scheme handler is installed on THIS handler's WebView and the WebView's
         * content rules let its URLs through. Null = this WebView has no media server (the chat pushes data: values). */
        MediaSchemeHandler? _mediaScheme;

        /** The MAUI WebView that MediaGrants knows as the owner, or null once the handler is disconnected. Never throws. */
        internal object? mediaOwner() => ((global::Microsoft.Maui.IElementHandler)this).VirtualView;

        protected override void ConnectHandler(WKWebView platformView)
        {
            base.ConnectHandler(platformView);

            // The media origin serves only when its scheme handler is really in this WebView (never for a mini app, never with the switch OFF).
            if (_mediaScheme != null && mediaOwner() is global::Microsoft.Maui.Controls.WebView mediaElement && SPIXI.MediaGrants.hostOk(mediaElement.ClassId))
            {
                SPIXI.MediaGrants.serverUp(mediaElement);
            }

            //var previousDelegate = platformView.NavigationDelegate;
            _navigationDelegate = new SecureNavigationDelegate(this);
            _uiDelegate = new MediaCaptureUIDelegate(this);   // the delegate asks this handler which kind of page it serves
            platformView.NavigationDelegate = _navigationDelegate;
            platformView.UIDelegate = _uiDelegate;   // iOS scan: without this getUserMedia is auto-denied

            platformView.ScrollView.ContentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentBehavior.Never;
            platformView.ScrollView.ScrollEnabled = false;
            platformView.ScrollView.Bounces = false;

            // Pinch belongs to the chat page (the size of the message text), so the zoom of the WebView itself
            // is off. The redesigned pages clamp their viewport, which WKWebView obeys; this is for the older
            // pages with no clamp. Best effort: WebKit can take the zoom scales from a page's viewport meta
            // again at a navigation. It also holds for the mini-app WebView: it is presentation only and gives
            // no privilege.
            platformView.ScrollView.MinimumZoomScale = 1;
            platformView.ScrollView.MaximumZoomScale = 1;

            // Safari Web Inspector: from iOS 16.4 a WKWebView is not in the Develop menu unless this is set.
            // DEBUG only: a build that ships must never show its WebViews to a connected computer.
#if DEBUG
            if (OperatingSystem.IsIOSVersionAtLeast(16, 4) || OperatingSystem.IsMacCatalystVersionAtLeast(16, 4))
            {
                platformView.Inspectable = true;
            }
#endif

            // Remove the iOS keyboard accessory bar (up/down arrows and checkmark)
            var assistantItem = platformView.InputAssistantItem;
            if (assistantItem != null)
            {
                assistantItem.LeadingBarButtonGroups = Array.Empty<UIBarButtonItemGroup>();
                assistantItem.TrailingBarButtonGroups = Array.Empty<UIBarButtonItemGroup>();
            }

            // Try swizzling WKContentView's inputAccessoryView to return nil
            TrySwizzleInputAccessoryView();
        }

        protected override void DisconnectHandler(WKWebView platformView)
        {
            // release the strong delegate roots with the WebView that they served
            _navigationDelegate = null;
            _uiDelegate = null;
            if (mediaOwner() is object mediaElement) SPIXI.MediaGrants.serverDown(mediaElement);   // the handler is gone: its WebView serves no picture any more
            base.DisconnectHandler(platformView);
        }

        /* The content rules: block everything, then the exceptions. WebKit reads "url-filter" as a regular
         * expression and SEARCHES with it, so an exception with no anchor also passes a URL that only CONTAINS
         * an allowed one. The exceptions mirror Utils.IsAllowedURL, the gate of Android and Windows: tenor and
         * giphy with "^…$"; apps.spixi.io with "^" and a free tail (IsAllowedURL uses StartsWith there, and the
         * mirror must not be stricter); "^file://". The BLOCK rule ".*" has no anchor and needs none: it must
         * match every URL. */
        const string anchoredContentRules = """
                [
                    {
                        "trigger": { "url-filter": ".*" }, 
                        "action": { "type": "block" }
                    },
                    {
                        "trigger": { "url-filter": "^file://" },
                        "action": { "type": "ignore-previous-rules" }
                    },
                    {
                        "trigger": { "url-filter": "^https://[A-Za-z0-9]+\\.tenor\\.com/[A-Za-z0-9_/=%\\?\\-\\.\\&]+$" },
                        "action": { "type": "ignore-previous-rules" }
                    },
                    {
                        "trigger": { "url-filter": "^https://[A-Za-z0-9]+\\.giphy\\.com/[A-Za-z0-9_/=%\\?\\-\\.\\&]+$" },
                        "action": { "type": "ignore-previous-rules" }
                    },
                    {
                        "trigger": { "url-filter": "^https://apps\\.spixi\\.io/.*" },
                        "action": { "type": "ignore-previous-rules" }
                    }
                ]
                """;

        /* The older rule list, without anchors: the fallback of compileContentRules for a WebKit that refuses
         * the anchored list. An exception of this list can match inside a longer URL, but the list still
         * blocks every host that matches no exception, which is better than no rule list. */
        const string unanchoredContentRules = """
                [
                    {
                        "trigger": { "url-filter": ".*" }, 
                        "action": { "type": "block" }
                    },
                    {
                        "trigger": { "url-filter": "file://.*" },
                        "action": { "type": "ignore-previous-rules" }
                    },
                    {
                        "trigger": { "url-filter": "https://[A-Za-z0-9]+\\.tenor\\.com/[A-Za-z0-9_/=%\\?\\-\\.\\&]+" },
                        "action": { "type": "ignore-previous-rules" }
                    },
                    {
                        "trigger": { "url-filter": "https://[A-Za-z0-9]+\\.giphy\\.com/[A-Za-z0-9_/=%\\?\\-\\.\\&]+" },
                        "action": { "type": "ignore-previous-rules" }
                    },
                    {
                        "trigger": { "url-filter": "https://apps\\.spixi\\.io/[A-Za-z0-9_/=%\\?\\-\\.\\&]+" },
                        "action": { "type": "ignore-previous-rules" }
                    }
                ]
                """;

        /* Chooses the WebView. The mini-app WebView gets its own in-memory data store
         * (createIsolatedMiniAppView): third-party code must not read the localStorage of our pages (the spixi.*
         * keys; some hold a peer address or an unsent text). The store must be chosen BEFORE the WKWebView exists:
         * Configuration returns a COPY, and a store assigned to the copy changes nothing (an object reached
         * through it, as the content controller below, is live). A mini app keeps its data through the C#
         * storage commands. Every failure falls back to MAUI's own WebView: no page of ours loses its storage. */
        protected override WKWebView CreatePlatformView()
        {
            WKWebView? mediaView = createMediaView();   // null for a mini app, with the switch OFF and on any failure: the path below, unchanged
            if (mediaView != null)
            {
                compileContentRules(mediaView, "ContentBlockingRulesMedia", withMediaRule(anchoredContentRules), false, mediaRuleLost);
                return mediaView;
            }
            WKWebView platformView = createIsolatedMiniAppView() ?? base.CreatePlatformView();
            compileContentRules(platformView, "ContentBlockingRules", anchoredContentRules, false);
            return platformView;
        }

        /* The media origin: the WebView of one of OUR pages gets the handler of the scheme "spixi-media". A scheme handler
         * can only be set on the configuration BEFORE the WKWebView exists (the same reason as the mini-app store above), so
         * the view is built here from MAUI's own configuration plus the handler. Only for a host that is PROVEN not a mini
         * app (isTrustedHost fails closed) and with the switch ON. Any failure returns null: the caller builds the view as
         * before (the mini-app view or MAUI's own), _mediaScheme stays null (it is set last), no server is announced and the
         * chat keeps the data: path. No log line. */
        WKWebView? createMediaView()
        {
            if (!SPIXI.ImgurlFlags.MediaOrigin || !isTrustedHost()) return null;
            try
            {
                var configuration = MauiWKWebView.CreateConfiguration();
                var scheme = new MediaSchemeHandler(this);
                configuration.SetUrlSchemeHandler(scheme, SPIXI.MediaGrants.Scheme);
                var view = new MauiWKWebView(CoreGraphics.CGRect.Empty, this, configuration);
                _mediaScheme = scheme;
                return view;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /* The block rule would also block the media scheme, so a WebView with the scheme handler compiles the anchored list
         * plus ONE more exception: the media URL form, anchored at both ends and case-sensitive. The filter syntax has no
         * counted repetition, so MediaGrants.tryServe checks the length of 32, not this rule. The scheme has no network
         * behind it: the rule lets no request leave the device. The unanchored fallback list does NOT get the exception.
         * If the list with the exception does not compile, the media server of this WebView is taken down (mediaRuleLost)
         * and the plain anchored list is compiled under its own name, with its own fallback. */
        const string mediaContentRule = ",{\"trigger\":{\"url-filter\":\"^spixi-media://m/[0-9a-f]+$\",\"url-filter-is-case-sensitive\":true},\"action\":{\"type\":\"ignore-previous-rules\"}}";

        static string withMediaRule(string rules)
        {
            int end = rules.LastIndexOf(']');   // the end of the JSON array: the exception goes last, after the block rule
            return end < 0 ? rules : rules.Insert(end, mediaContentRule);
        }

        void mediaRuleLost()
        {
            _mediaScheme = null;
            if (mediaOwner() is object element) SPIXI.MediaGrants.serverDown(element);
        }

        /* Builds the mini-app WebView with its own in-memory website data store. Returns null when the host is
         * not a mini app, and null when the view cannot be built: the caller then uses MAUI's own WebView. */
        WKWebView? createIsolatedMiniAppView()
        {
            if (!isMiniAppHost()) return null;
            try
            {
                var configuration = MauiWKWebView.CreateConfiguration();
                configuration.WebsiteDataStore = WKWebsiteDataStore.NonPersistentDataStore;
                return new MauiWKWebView(CoreGraphics.CGRect.Empty, this, configuration);
            }
            catch (Exception ex)
            {
                /* Loud on purpose: the fallback shares the storage of our pages with third-party code. */
                IXICore.Meta.Logging.error("Mini-app storage isolation failed ({0}). This WebView uses the default data store.", ex.GetType().Name);
                return null;
            }
        }

        /* Compiles a rule list and attaches it. The rule list is the ONLY gate for subresources on iOS
         * (DecidePolicy sees navigations, not image loads), so a failed compile must not end with no rules and
         * no sign: first the anchored list; if WebKit refuses it, the unanchored list (the app loses the
         * anchors, never all of its blocking); if that fails too, an error line, because nothing else can be
         * attached. A log line has fixed words and WebKit's own message: no user data. */
        static void compileContentRules(WKWebView platformView, string identifier, string rules, bool isFallback, Action? anchoredFailed = null)
        {
            WKContentRuleListStore.DefaultStore.CompileContentRuleList(identifier, rules,
                (compiledRuleList, error) =>
                {
                    if (error == null && compiledRuleList != null)
                    {
                        platformView.Configuration.UserContentController.AddContentRuleList(compiledRuleList);
                        if (isFallback)
                        {
                            IXICore.Meta.Logging.error("Content blocking: the UNANCHORED fallback rule list is active. Remote subresources are blocked, but the F1(a) substring bypass is open.");
                        }
                        return;
                    }
                    string reason = error?.LocalizedDescription ?? "the compiler returned no rule list";
                    if (anchoredFailed != null)
                    {
                        // The list with the media exception did not compile: the media server goes, and the WebView gets the plain anchored list with its own ladder.
                        try { anchoredFailed(); } catch (Exception) { }
                        IXICore.Meta.Logging.error("Content blocking: the rule list with the media exception did not compile ({0}). This WebView serves no media link; compiling the anchored list.", reason);
                        compileContentRules(platformView, "ContentBlockingRules", anchoredContentRules, false);
                        return;
                    }
                    if (!isFallback)
                    {
                        IXICore.Meta.Logging.error("Content blocking: the anchored rule list did not compile ({0}). Trying the unanchored fallback.", reason);
                        compileContentRules(platformView, "ContentBlockingRulesUnanchored", unanchoredContentRules, true);
                        return;
                    }
                    IXICore.Meta.Logging.error("Content blocking: NO rule list is attached ({0}). Remote subresources are NOT blocked in this WebView.", reason);
                });
        }


        // ObjC runtime imports for method swizzling
        [DllImport("/usr/lib/libobjc.A.dylib")]
        static extern IntPtr objc_getClass(string name);
 
        [DllImport("/usr/lib/libobjc.A.dylib")]
        static extern IntPtr sel_registerName(string name);
 
        [DllImport("/usr/lib/libobjc.A.dylib")]
        static extern IntPtr class_getInstanceMethod(IntPtr cls, IntPtr sel);
 
        [DllImport("/usr/lib/libobjc.A.dylib")]
        static extern IntPtr method_getImplementation(IntPtr method);
 
        [DllImport("/usr/lib/libobjc.A.dylib")]
        static extern IntPtr method_setImplementation(IntPtr method, IntPtr imp);
 
        // Delegates must match Objective-C IMP signature: id (*IMP)(id, SEL, ...)
        // We return nil (IntPtr.Zero) for inputAccessoryView
        delegate IntPtr InputAccessoryViewDelegate(IntPtr self, IntPtr _cmd);
        static InputAccessoryViewDelegate? _returnNilDelegate;
        static IntPtr _originalImp = IntPtr.Zero;
 
        static void TrySwizzleInputAccessoryView()
        {
            if (_swizzled)
                return;
 
            try
            {
                var cls = objc_getClass("WKContentView");
                if (cls == IntPtr.Zero)
                    return;
 
                var selector = sel_registerName("inputAccessoryView");
                var method = class_getInstanceMethod(cls, selector);
                if (method == IntPtr.Zero)
                    return;
 
                _originalImp = method_getImplementation(method);
 
                _returnNilDelegate ??= new InputAccessoryViewDelegate(ReturnNil);
                var imp = Marshal.GetFunctionPointerForDelegate(_returnNilDelegate);
 
               method_setImplementation(method, imp);
                _swizzled = true;
            }
            catch
            {
                // Ignore failures (iOS internals may change)
            }
        }
 
        static IntPtr ReturnNil(IntPtr self, IntPtr _cmd) => IntPtr.Zero;
    }
}
