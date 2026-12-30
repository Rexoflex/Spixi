using Microsoft.Maui.Handlers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.Web.WebView2.Core;
using SPIXI;
using System;
using System.IO;
using System.Text.RegularExpressions;

namespace Spixi.Platforms.Windows
{
    public class WindowsWebViewHandler : WebViewHandler
    {
        /* The store folder is set up before the first WebView exists, so every WebView2 environment reads it. */
        protected override WebView2 CreatePlatformView() { WebViewStoreFolder.ensure(); return base.CreatePlatformView(); }

        protected override void ConnectHandler(WebView2 platformView)
        {
            base.ConnectHandler(platformView);

            void AttachWebResourceRequested(CoreWebView2 core)
            {
                // Add filter for all resources
                core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All, CoreWebView2WebResourceRequestSourceKinds.All);

                // Prevent multiple subscriptions
                core.WebResourceRequested -= CoreWebView2_WebResourceRequested;
                core.WebResourceRequested += CoreWebView2_WebResourceRequested;

                dropMiniAppPrivileges(core);

                /* The WebView2 browser process was started with the store variable in its environment, and an external
                 * scheme that the runtime launches by itself would hand that variable to the started app: with the
                 * variable ours, the runtime launches nothing (C#'s own launches remove it, WebViewStoreFolder.launch). */
                try
                {
                    core.LaunchingExternalUriScheme -= Core_LaunchingExternalUriScheme;
                    if (WebViewStoreFolder.owned) core.LaunchingExternalUriScheme += Core_LaunchingExternalUriScheme;
                }
                catch (Exception) { }   // a runtime without the event: the media server below still comes up

                /* The media origin: the handler above answers the media URLs for this WebView from here on. Never for a mini
                 * app, never with the switch OFF (MediaGrants.hostOk), never for a host this code cannot name. */
                if (((global::Microsoft.Maui.IElementHandler)this).VirtualView is global::Microsoft.Maui.Controls.WebView element && MediaGrants.hostOk(element.ClassId))
                    MediaGrants.serverUp(element);
            }

            if (platformView.CoreWebView2 != null)
            {
                AttachWebResourceRequested(platformView.CoreWebView2);
            }
            else
            {
                platformView.CoreWebView2Initialized += (s, e) =>
                {
                    if (platformView.CoreWebView2 != null)
                        AttachWebResourceRequested(platformView.CoreWebView2);
                };
            }
        }

        protected override void DisconnectHandler(WebView2 platformView)
        {
            if (((global::Microsoft.Maui.IElementHandler)this).VirtualView is object element)
                MediaGrants.serverDown(element);   // the handler is gone: its WebView serves no picture any more
            base.DisconnectHandler(platformView);
        }

        /* A mini app is the code of another publisher. Its WebView has ClassId="miniapp" (Pages/MiniApps/MiniAppPage.xaml), and here, with the switch
         * on, it loses what a page of ours has: the developer tools (SpixiContentPage.webViewNavigating keeps them off at each navigation), host
         * objects, every permission question (all are denied), new windows and downloads. Nothing is added for any WebView.
         * Scripts and IsWebMessageEnabled stay as they are, on purpose. The bridge of a mini app is `location.href = "ixian:…"`
         * (MiniAppPage.onNavigating) one way and EvaluateJavaScriptAsync the other, and without scripts no mini app runs.
         * The marker is read from the MAUI view when the CoreWebView2 is there; XAML has set it before the handler exists. */
        private void dropMiniAppPrivileges(CoreWebView2 core)
        {
            if (!SpixiFlags.WinAppMarker)
            {
                return;
            }
            var element = VirtualView as global::Microsoft.Maui.Controls.WebView;
            if (element == null || !SafetyRules.isMiniAppMarker(element.ClassId))
            {
                return;
            }
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.PermissionRequested -= MiniApp_PermissionRequested;
            core.PermissionRequested += MiniApp_PermissionRequested;
            core.NewWindowRequested -= MiniApp_NewWindowRequested;
            core.NewWindowRequested += MiniApp_NewWindowRequested;
            core.DownloadStarting -= MiniApp_DownloadStarting;   // as on Android and iOS: a mini app saves no file
            core.DownloadStarting += MiniApp_DownloadStarting;
        }

        private void Core_LaunchingExternalUriScheme(object? sender, CoreWebView2LaunchingExternalUriSchemeEventArgs args) => args.Cancel = true;

        // A download of a mini app is cancelled: no file comes into the Downloads folder.
        private void MiniApp_DownloadStarting(object? sender, CoreWebView2DownloadStartingEventArgs args)
        {
            args.Cancel = true;
        }

        // A mini app gets no permission of the device on Windows, and no question comes up.
        private void MiniApp_PermissionRequested(object? sender, CoreWebView2PermissionRequestedEventArgs args)
        {
            args.State = CoreWebView2PermissionState.Deny;
        }

        // window.open and target=_blank of a mini app open nothing (Handled, with no window).
        private void MiniApp_NewWindowRequested(object? sender, CoreWebView2NewWindowRequestedEventArgs args)
        {
            args.Handled = true;
        }

        private void CoreWebView2_WebResourceRequested(object? sender, CoreWebView2WebResourceRequestedEventArgs args)
        {
            var uri = args.Request.Uri;
            if (ImgurlFlags.MediaOrigin && uri.StartsWith(MediaGrants.Host, StringComparison.OrdinalIgnoreCase))
            {
                answerMedia(sender as CoreWebView2, args);
                return;
            }
            if (!Utils.IsAllowedURL(uri))
            {
                // Block by providing an empty response
                var env = (sender as CoreWebView2)?.Environment;
                if (env != null)
                    args.Response = env.CreateWebResourceResponse(null, 403, "Blocked", "");
            }
        }

        /* THE MEDIA ORIGIN. With ImgurlFlags.MediaOrigin ON every request for the media host ends here (OFF: the URL gate blocks it), before the URL
         * gate above and for every WebView. The answer is set at once, on the event's own thread (no deferral): FIRST a 404 with no body, then — only
         * when MediaGrants holds bytes for THIS handler's own MAUI WebView under exactly this URL — the bytes. A response set on the event is the
         * whole answer, so the request never reaches the network; no file is read (the bytes are C#'s own JPEG, held by the grant). A mini app's
         * WebView and a disconnected handler have no server: they keep the 404. No log line. The environment is the event sender's, else the platform
         * view's. */
        private void answerMedia(CoreWebView2? core, CoreWebView2WebResourceRequestedEventArgs args)
        {
            try
            {
                var env = core?.Environment ?? PlatformView?.CoreWebView2?.Environment;
                if (env == null) return;
                args.Response = env.CreateWebResourceResponse(null, 404, "Not Found", MediaGrants.HeaderLines);
                object? owner = ((global::Microsoft.Maui.IElementHandler)this).VirtualView;
                if (owner != null && args.Request.Method == "GET" && MediaGrants.tryServe(owner, args.Request.Uri, out byte[] bytes))
                    args.Response = env.CreateWebResourceResponse(new MemoryStream(bytes, false).AsRandomAccessStream(), 200, "OK", "Content-Type: " + MediaGrants.ContentType + "\r\n" + MediaGrants.HeaderLines);
            }
            catch (Exception) { }
        }
    }
}