using IXICore;
using IXICore.Meta;
using SPIXI.MiniApps;
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.VoIP;
using Spixi;
using IXICore.Streaming;
using Page = Microsoft.Maui.Controls.Page;
using Application = Microsoft.Maui.Controls.Application;
using NavigationPage = Microsoft.Maui.Controls.NavigationPage;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.ApplicationModel;
using System.IO;
using System;
using System.Threading;
using System.Threading.Tasks;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui;

#if IOS || MACCATALYST
using Microsoft.Maui.Controls.PlatformConfiguration;
using Microsoft.Maui.Controls.PlatformConfiguration.iOSSpecific;
#endif

#if IOS
using UIKit;        // the native keyboard-frame observer
using Foundation;
#endif

#if WINDOWS
using Microsoft.Web.WebView2.Core;
using Microsoft.Maui.Platform;
#endif

namespace SPIXI
{
    /* SpixiContentPage: the base class of every page that shows one WebView. The map of this file, in its order:
     *   1. The WebView of the page: loadPage, the native grounds (applyPageSurfaceColor), the message queue to the
     *      shell (sendMessage), the platform chrome (applyPlatformPageChrome: the insets and the system bars).
     *   2. "Load, then move": PreloadOp (one navigation that stages a page unseen) and the static state.
     *   3. The privacy shield: the cover in the background and while a lock is on its way.
     *   4. The parked overlay (representParkedOverlay) and the spare chat page (warm, keep over a sleep, take).
     *   5. The lock in place (liveLockPage, isLockStaging, closeModalOverlay) and setOverlayHost.
     *   6. The call surface (acceptsCallPushes, broadcastCallState).
     *   7. The close of an overlay (closeOverlay, the slide-out) and the system bars after a close.
     *   8. The cover handshake of Account, the host hooks, the column motion, the layout of pinned overlays.
     *   9. The open: warmParkedOverlay, pushPageLoaded (pages and overlays), pushModalLoaded (the lock) and
     *      presentPreload (where a staged page becomes visible).
     *  10. The slide clock. Android: the hold of a chat present until its WebView has drawn, the tap shield, the
     *      container of a stage, the ride of chat info on a chat swap. Then the reveal (revealStage, slideStageIn)
     *      and cancelPreload.
     *  11. The localized document: reload, generatePage and its cache, the fallback ladder.
     *  12. Alerts, the call words (onAppAccept, onAppReject), the page life (updateScreen, OnAppearing,
     *      OnDisappearing → Dispose) and the shared words of every page (onNavigatingGlobal: painted, moment,
     *      cdping, copy, haptic, hangUp).
     *  13. iOS: the keyboard inset. Dispose, and the navigation helpers (popPageAsync, popToRootAsync, removePage).
     *  14. Two helpers for contacts (contactRelationFor, sendContactRequestGuarded).
     * Two more files hold parts of this class: SpixiContentPage.KeyCover.cs (the keys under a lock: syncKeyCover,
     * lockCoverWaits) and SpixiContentPage.Life.cs (the memory trim, onTornDown, isCovered).
     * Three rules for the whole file:
     *   - Each page keeps its OWN WebView, JS context and bridge (SECURITY.md §1). A stage hosts only the native view.
     *   - The static state of navigation (activePreload, overlayStack, modalOverlayOp, parkedOverlay, spareChatOp …)
     *     belongs to preloadLock: take the lock to read or write it. The statics of the privacy shield and of the
     *     idle gate have no lock: they are for the main thread only. Touch a view on the main thread only.
     *   - In the present, hold and close paths the ORDER of the statements is the behaviour. A comment there says
     *     why one line stands before another: keep that order.
     * The temporary diagnostics have the log words [P1], [CDPERF], [MEMDIAG] and [WV2]; scripts read these lines. */
    public partial class SpixiContentPage : ContentPage, IDisposable
    {
        public bool CancelsTouchesInView = true;
        // volatile: sendMessage reads it on pool threads while the UI thread sets it and drains the queue.
        public volatile bool pageLoaded = false;
        // Concurrent: a loader thread adds entries (through sendMessage) while the main thread drains, with no lock.
        private ConcurrentQueue<string> messageQueue = new ConcurrentQueue<string>();
        protected WebView? _webView = null;
        public WebView WebView
        {
            get
            {
                return _webView!;
            }
        }

        private string? loadedHtmlFileName = null;

        /* True when this page shows a document that loadPage generated. Only such a page gains from reload(): it runs
         * generatePage again, where the *SL{} values are filled in. MiniAppPage sets _webView itself and never calls
         * loadPage, so it answers false: the sweeps leave third-party content alone, and a theme change does not start a
         * running mini app again. */
        public bool hasGeneratedContent
        {
            get
            {
                return loadedHtmlFileName != null;
            }
        }

        /* True for a page that paints its OWN ground over the app: the desktop Downloads dialog (a native scrim around a
         * WebView of the size of its card, because a WebView2 cannot be see-through). pushPageLoaded then keeps the stage
         * transparent, and applyPageSurfaceColor leaves the background of the page's root content alone. */
        internal virtual bool ownsStageGround
        {
            get { return false; }
        }

        /* The chat's native android.webkit.WebView keeps a transparent base colour for its whole life (the renderer makes it
         * transparent). A change of that colour makes Chromium raster the whole view again: one flat frame when a held chat
         * is released. Nothing shows through: chat.html paints its own opaque ground and the MAUI grounds are under it.
         * Every other page sets the native colour (applyPageSurfaceColor). */
        private bool keepsNativeWebViewTransparent
        {
            get { return this is SingleChatPage; }
        }

        /* The same for the chat's MAUI WebView background, on Android only: there the compat renderer maps it onto a layer
         * of the WebView stack. applyPageSurfaceColor sets it transparent one time. */
        private bool keepsMauiWebViewTransparent
        {
            get
            {
#if ANDROID
                return keepsNativeWebViewTransparent;
#else
                return false;
#endif
            }
        }

        // The native colour behind and on this page's WebView: the surface that its shell paints, so that a frame before
        // the first paint matches the shell.
        protected Color pageSurfaceColor = ThemeManager.getSurfaceColor();
        // The same value as a hex string (the value of the last applyPageSurfaceColor pass).
        private string pageSurfaceColorString = ThemeManager.getSurfaceColorString();

        // The surface colour of a shell, by the name of its file.
        private static Color surfaceColorFor(string html_file_name)
        {
            return Color.FromArgb(surfaceColorStringFor(html_file_name));
        }

        /* The page's surface colour for the theme of NOW. pageSurfaceColorString holds the value of the last
         * applyPageSurfaceColor pass and can be one theme behind; a painter of the system bars reads this instead. */
        protected string liveSurfaceColorString()
        {
            return surfaceColorStringFor(loadedHtmlFileName ?? "");
        }

        /* May this page paint the Android system-bar strip on its chrome pass? True for every page but the blank spare chat
         * page (SingleChatPage overrides it). Read in applyPlatformPageChrome only. */
        protected virtual bool ownsSystemBarStrip
        {
            get { return true; }
        }

        /* The colour that decides the glyphs of the system bar (dark or light). The WebView paints under the status bar, so
         * the answer is what the shell draws there: a page whose top differs from its surface overrides this (HomePage:
         * its tabs differ). Resolved now, never from the cached field. */
        protected virtual string systemBarSurfaceColorString()
        {
            return liveSurfaceColorString();
        }

        // The surface colour of a shell as a hex string (Android's painter of the bar strip takes a string).
        private static string surfaceColorStringFor(string html_file_name)
        {
            switch (html_file_name)
            {
                case "lock.html":
                    return "#13171b";
                // The launch flow is dark in both themes: the top colour of the shell's launch gradient, which the shell also
                // paints first. The lock keeps its own value.
                case "intro.html":
                    return "#1b163c";
                // The call page is dark in both themes; the same value as call.html's own ground.
                case "call.html":
#if WINDOWS || MACCATALYST
                    // Desktop: the call page is see-through (CallPage.stageGround); the app shows dimmed behind the ring.
                    return "#00000000";
#else
                    return "#14161c";
#endif
                default:
                    return ThemeManager.getSurfaceColorString();
            }
        }

        /* Windows only, a temporary diagnostic: one clock per page object. wv2Stamp logs "[WV2] <file> <what> t=<ms>"
         * (fixed words and integers) at the load, at the committed navigation and when the stage is shown. */
#if WINDOWS
        private readonly System.Diagnostics.Stopwatch wv2Clock = System.Diagnostics.Stopwatch.StartNew();
        private void wv2Stamp(string what)
        {
            IXICore.Meta.Logging.info("[WV2] " + (loadedHtmlFileName ?? "?") + " " + what + " t=" + wv2Clock.ElapsedMilliseconds);
        }
#endif

        public void loadPage(WebView web_view, string html_file_name)
        {
            pageLoaded = false;
            _webView = web_view;
            loadedHtmlFileName = html_file_name;
            if (!memCounted)   // [MEMDIAG]: one count per instance; a second loadPage does not count again
            {
                memCounted = true;
                System.Threading.Interlocked.Increment(ref memHeld);
                System.Threading.Interlocked.Increment(ref memLoaded);
            }
#if WINDOWS
            wv2Stamp("load");
#endif

            // Paint the shell's surface, in the theme of now, behind and on the WebView: a native frame before the first paint
            // then matches the shell.
            applyPageSurfaceColor();

            _webView.Source = generatePage(html_file_name);
            _webView.Navigated += webViewNavigated;
            _webView.Navigating += webViewNavigating;
        }

#if ANDROID
        /* The native android.webkit.WebView behind a MAUI WebView, or null. Every WebView of the app uses the compat
         * renderer, so Handler.PlatformView is the SpixiWebviewRenderer2 ViewGroup and the WebView is its Control. A mini-app
         * WebView (ClassId "miniapp") answers null on purpose: it keeps the engine's white base. */
        internal static Android.Webkit.WebView? nativeWebViewOf(WebView? wv)
        {
            if (wv == null || wv.ClassId == "miniapp")
            {
                return null;
            }
            if (wv.Handler?.PlatformView is Android.Webkit.WebView direct)
            {
                return direct;
            }
            return (wv.Handler?.PlatformView as global::Spixi.Platforms.Android.Renderers.SpixiWebviewRenderer2)?.Control;
        }
#endif

        /* Sets the page, content and WebView backgrounds and the two cached surface fields. It has no effect outside this
         * page, so the theme sweep can call it for every page. applyPlatformPageChrome is different: on Android it also
         * paints the system bars, which are one pair for the whole process, so a sweep over all pages must not call it. */
        internal void applyPageSurfaceColor()
        {
            pageSurfaceColorString = surfaceColorStringFor(loadedHtmlFileName ?? "");
            pageSurfaceColor = Color.FromArgb(pageSurfaceColorString);
            this.BackgroundColor = pageSurfaceColor;
            if (Content != null && !ownsStageGround)   // a page that paints its own ground keeps the background of its root content
            {
                Content.BackgroundColor = pageSurfaceColor;
            }
            if (_webView != null)
            {
                /* The chat on Android keeps its MAUI WebView transparent (set one time; the compare prevents a second write): a
                 * background write there goes to a layer of the WebView stack. Its backing is the stage and content grounds
                 * (recolourStagedGrounds colours them at a theme change). Every other page, and the chat on the other platforms,
                 * gets the surface colour. */
                if (!keepsMauiWebViewTransparent)
                {
                    _webView.BackgroundColor = pageSurfaceColor;
                }
                else if (!Colors.Transparent.Equals(_webView.BackgroundColor))
                {
                    _webView.BackgroundColor = Colors.Transparent;
                }
#if ANDROID
                /* The MAUI BackgroundColor does not reliably reach the native android.webkit.WebView, and its renderer paints white
                 * until the document's first frame. So the colour is set on the native view too. The handler can be null when this
                 * runs from a constructor; a later surface pass sets the value then. */
                try
                {
                    Android.Webkit.WebView? nativeWebView = nativeWebViewOf(_webView);
                    if (nativeWebView != null && !keepsNativeWebViewTransparent)   // the chat keeps the renderer's transparent base
                    {
                        nativeWebView.SetBackgroundColor(Android.Graphics.Color.ParseColor(pageSurfaceColorString));
                    }
                }
                catch (Exception ex)
                {
                    // Cosmetic. A flash is better than a crash on the lock surface.
                    Logging.warn("applyPageSurfaceColor: native WebView background not applied: " + ex.Message);
                }
#endif
#if WINDOWS
                /* WebView2 paints its DefaultBackgroundColor (white by default) until the document's first frame, and a staged
                 * WebView can be composed before the first navigation event (where webViewNavigating sets the colour). So it is
                 * set here too, at every surface pass, as soon as the platform view is there. */
                try
                {
                    if (_webView.Handler?.PlatformView is Microsoft.Maui.Platform.MauiWebView wv2)
                    {
                        wv2.DefaultBackgroundColor = webViewDefaultGround().ToWindowsColor();   // ★ #1093
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("applyPageSurfaceColor: WebView2 DefaultBackgroundColor not applied: " + ex.Message);
                }
#endif
            }

            // A diagnostic for the lock page only (this method runs at every page load and every theme sweep): the colours as
            // the views report them now. They are read back, not echoed: what was set is not always what is on the screen.
            if ((loadedHtmlFileName ?? "") == "lock.html")
            {
#if ANDROID
                SPIXI.Meta.SLockDiag.mark("lock/bar-surfaces", Spixi.SPlatformUtils.describeBarSurfaces());
#endif
                SPIXI.Meta.SLockDiag.mark("lock/surface-applied",
                    "asked=" + pageSurfaceColorString
                    + " page=" + (BackgroundColor != null ? BackgroundColor.ToHex() : "null")
                    + " webViewBg=" + (_webView != null && _webView.BackgroundColor != null ? _webView.BackgroundColor.ToHex() : "null")
                    + " windowBg=#144576(styles.xml:37→splash_screen)");
            }
        }

        /** Main thread, after page.applyPageSurfaceColor (UIHelpers.pushThemeToAllPages). A page whose MAUI WebView stays
         *  transparent (the chat on Android) shows the stage and the moved page content under it, so a theme change must
         *  colour these again, for each op that stages or shows the page. Skipped while a hold keeps them transparent and
         *  for a page that paints its own stage ground. Every other page: nothing to do. */
        internal static void recolourStagedGrounds(SpixiContentPage page)
        {
            if (!page.keepsMauiWebViewTransparent)
            {
                return;
            }
            List<PreloadOp> ops = new List<PreloadOp>();
            lock (preloadLock)
            {
                ops.AddRange(overlayStack.FindAll(o => o.target == page));
                if (activePreload != null && activePreload.target == page && !ops.Contains(activePreload))
                {
                    ops.Add(activePreload);
                }
            }
            foreach (PreloadOp op in ops)
            {
                if (op.groundsHeld || op.target.ownsStageGround)
                {
                    continue;
                }
                op.stage.BackgroundColor = page.pageSurfaceColor;
                op.targetContent.BackgroundColor = page.pageSurfaceColor;
            }
        }

        /* The colour that WebView2 paints under the document (DefaultBackgroundColor; used in the Windows blocks only). The
         * page surface by default. The WebView2 of WinUI 3 has no transparent ground (alpha 0 is drawn as the theme's page
         * brush), so a page that must look see-through sizes its WebView to its content and overrides this with the colour
         * behind it (CallPage). */
        protected virtual Color webViewDefaultGround()
        {
            return pageSurfaceColor;
        }

        protected void webViewNavigating(object? sender, WebNavigatingEventArgs e)
        {
            // "Load, then move": a shell sends ixian:onload when it has started; if this page is being preloaded off-screen,
            // that signal presents it. A page that reveals later sets deferPreloadReady and calls signalPreloadReady() itself.
            // This handler runs AFTER the page's own onNavigating (the order of subscription), so the page has already handled
            // its onload when the page is presented. StartsWith on purpose: a page can match "ixian:onload" by prefix too.
            if (!deferPreloadReady
                && e.Url != null
                && e.Url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                signalPreloadReady();
            }
            /* A spare chat page that was taken while its shell was still starting attaches here: the shell has just started
             * (the page's own onNavigating ran first). One time only (Exchange). This event comes on the main thread, where
             * MainThread.BeginInvokeOnMainThread runs the action at once: the attach runs INSIDE this event, before the
             * lines below. It is a real post only for an event from another thread. */
            if (e.Url != null && e.Url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                Action? claimed = Interlocked.Exchange(ref spareAttachOnBoot, null);
                if (claimed != null)
                {
                    MainThread.BeginInvokeOnMainThread(claimed);
                }
            }
#if WINDOWS
            if (_webView == null) return;
            var mauiWebView = _webView.Handler?.PlatformView as Microsoft.Maui.Platform.MauiWebView;
            if (mauiWebView == null) return;
            // WebView2 paints its DefaultBackgroundColor (white by default) until the document's first paint: match it to the
            // page's ground. ToWindowsColor, not ToPlatform: on WinUI ToPlatform gives a Brush, and this property takes a
            // Windows.UI.Color.
            mauiWebView.DefaultBackgroundColor = webViewDefaultGround().ToWindowsColor();   // ★ #1093
            CoreWebView2 coreWebView2 = mauiWebView.CoreWebView2;
            if (coreWebView2 == null) return;
            coreWebView2.Settings.IsStatusBarEnabled = false;
            /* This handler runs at every navigation of every WebView, MiniAppPage's too. With the switch WinAppMarker on, a
             * WebView that has the mini-app marker (the sender's or this page's) keeps DevTools off; every shell has them on. */
            bool winMiniApp = SpixiFlags.WinAppMarker
                && (SafetyRules.isMiniAppMarker((sender as WebView)?.ClassId) || SafetyRules.isMiniAppMarker(_webView.ClassId));
            coreWebView2.Settings.AreDevToolsEnabled = !winMiniApp;
#if SPIXI_DEV_COEXIST
            p1HookConsole(coreWebView2, (sender as WebView)?.ClassId == "miniapp" || _webView.ClassId == "miniapp");   // [P1] diagnostic, temporary
#endif

#endif
        }

#if WINDOWS && SPIXI_DEV_COEXIST
        /* Dev builds only, a temporary diagnostic (the [P1] set). WebView2 has no path from the console to the log, so the
         * shells' "[P1] " lines reach ixian.log through the DevTools protocol (Runtime.consoleAPICalled). Our WebViews only
         * (never ClassId "miniapp"), one hook per CoreWebView2; only a string first argument that passes
         * P1Perf.isValidLine is logged, nothing else of the console. */
        private CoreWebView2? p1ConsoleCore = null;
        private CoreWebView2DevToolsProtocolEventReceiver? p1ConsoleReceiver = null;   // held so the subscription lives with the page
        private static int p1ConsoleWarned = 0;

        private async void p1HookConsole(CoreWebView2 core, bool miniApp)
        {
            if (miniApp || ReferenceEquals(p1ConsoleCore, core))
            {
                return;
            }
            p1ConsoleCore = core;
            try
            {
                p1ConsoleReceiver = core.GetDevToolsProtocolEventReceiver("Runtime.consoleAPICalled");
                p1ConsoleReceiver.DevToolsProtocolEventReceived += p1OnConsoleApiCalled;
                await core.CallDevToolsProtocolMethodAsync("Runtime.enable", "{}");
                try
                {
                    // No stack trace with a console event: its frames can make the event JSON longer than the limit of
                    // p1OnConsoleApiCalled, which then drops the line.
                    await core.CallDevToolsProtocolMethodAsync("Runtime.setMaxCallStackSizeToCapture", "{\"size\":0}");
                }
                catch (Exception ex)
                {
                    p1ConsoleWarn(ex);
                }
            }
            catch (Exception ex)
            {
                p1ConsoleWarn(ex);
            }
        }

        private static void p1OnConsoleApiCalled(object? sender, CoreWebView2DevToolsProtocolEventReceivedEventArgs e)
        {
            try
            {
                string json = e.ParameterObjectAsJson;
                if (json == null || json.Length > 16384 || json.IndexOf("[P1] shell ", StringComparison.Ordinal) < 0)
                {
                    return;   // cheap pre-filter: only a shell [P1] line is ever parsed (16 KiB: the event JSON, not the line — the line itself is ≤ ~700 chars by the grammar)
                }
                using (System.Text.Json.JsonDocument doc = System.Text.Json.JsonDocument.Parse(json))
                {
                    System.Text.Json.JsonElement root = doc.RootElement;
                    if (root.ValueKind == System.Text.Json.JsonValueKind.Object
                        && root.TryGetProperty("args", out System.Text.Json.JsonElement args)
                        && args.ValueKind == System.Text.Json.JsonValueKind.Array
                        && args.GetArrayLength() > 0)
                    {
                        System.Text.Json.JsonElement first = args[0];
                        if (first.ValueKind == System.Text.Json.JsonValueKind.Object
                            && first.TryGetProperty("value", out System.Text.Json.JsonElement value)
                            && value.ValueKind == System.Text.Json.JsonValueKind.String)
                        {
                            string? s = value.GetString();
                            // Shell lines only, through logSafe (the Android console path's rule, no clamp), grammar on its output.
                            s = P1Perf.acceptShellConsole(s, x => Utils.logSafe(x, 0));
                            if (s != null && P1Perf.isValidLine(s))
                            {
                                Logging.info(s);
                            }
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                p1ConsoleWarn(ex);
            }
        }

        // One warn per process, a fixed sentence + the exception's type name (never its message).
        private static void p1ConsoleWarn(Exception ex)
        {
            if (Interlocked.Exchange(ref p1ConsoleWarned, 1) == 0)
            {
                Logging.warn("P1Perf: console hook failed (" + ex.GetType().Name + ")");
            }
        }
#endif

        protected async void webViewNavigated(object? sender, WebNavigatedEventArgs e)
        {
#if WINDOWS
            wv2Stamp("navigated");
#endif
            if (pageLoaded = await checkIfPageLoaded())
            {
                processMessageQueue();
            }
        }

        private void evaluateJavascript(string script)
        {
            if (_webView == null)
                return;

            MainThread.BeginInvokeOnMainThread(() => {
                try
                {
                    if (_webView == null)
                        return;
                    _webView.EvaluateJavaScriptAsync("try{ " + script + " }catch(e){  }");
                }
                catch { }
            });
        }

        private void processMessageQueue()
        {
            if (_webView == null)
                return;

            // TryDequeue, not Count and then Dequeue: another thread can take the entry between the two.
            while (messageQueue.TryDequeue(out string message))
            {
                evaluateJavascript(message);
            }
        }

        public void sendMessage(string msg)
        {
            if (P1Perf.enabled)
            {
                try { p1SpareAfterPush(msg, !(pageLoaded && _webView != null)); } catch (Exception) { }   // [P1] probe, temporary
            }
            if (pageLoaded && _webView != null)
            {
                evaluateJavascript(msg);
            }
            else
            {
                messageQueue.Enqueue(msg);
                /* Test again after the enqueue: a pool thread can read pageLoaded == false just before the UI thread sets it and
                 * drains the queue, and nothing would drain this entry later. The drain is handed to the MAIN thread and never
                 * runs on a pool thread: a second drainer there could deliver an earlier entry after a later one. So every
                 * dequeue is on one thread, in the order of the queue. */
                if (pageLoaded && _webView != null)
                {
                    MainThread.BeginInvokeOnMainThread(processMessageQueue);
                }
            }
        }

        // The platform chrome of the page: the insets (native padding, or pushes to the shell), the page background and,
        // on Android, the system-bar strip. It runs when the page has loaded (webViewNavigated → checkIfPageLoaded), after
        // the present of a preloaded page that pushes it (PushAsync or PushModalAsync: the page loads staged off-screen,
        // where the iOS safe area reads zero), when a parked page is shown again, when the spare chat page gets its
        // friend, and on Android at OnAppearing.
        internal void applyPlatformPageChrome()
        {
            // First take the surface from the theme of now: after a theme change the cached fields are one theme behind.
            applyPageSurfaceColor();
#if IOS || MACCATALYST
            // Edge to edge: every shell has viewport-fit=cover and pads its own chrome with env(safe-area-inset-*). The page
            // background stays: it is the frame before the first paint and the backing for transitions and the keyboard. Only
            // a page with no generated content (MiniAppPage: third-party HTML, which cannot be expected to know the insets)
            // gets the native inset padding.
            if (!hasGeneratedContent)
            {
                var insets = this.On<iOS>().SafeAreaInsets();
                this.Padding = new Thickness(0, insets.Top, 0, 10);
            }
            else
            {
                this.Padding = new Thickness(0);
            }

            this.BackgroundColor = pageSurfaceColor;
#endif
#if MACCATALYST
            /* A diagnostic: the shells draw the title-bar hairline at y = --safe-top, and it has no height when that inset is
             * 0. Logged when the value changes (the first pass can run staged off-screen, where the inset reads zero). A number
             * only, no page or user data. */
            if (hasGeneratedContent)
            {
                try
                {
                    double macTop = this.On<iOS>().SafeAreaInsets().Top;
                    // A page that is shown as an overlay is never presented itself (its Content is moved into the host's stage), so
                    // its own safe area reads 0. The window's inset is logged beside it.
                    double winTop = 0;
                    try
                    {
                        var uiWin = Application.Current?.Windows?.FirstOrDefault()?.Handler?.PlatformView as UIKit.UIWindow;
                        if (uiWin != null)
                        {
                            winTop = uiWin.SafeAreaInsets.Top;
                        }
                    }
                    catch (Exception) { }
                    /* The inset that goes to the shell is the WebView's MEASURED overlap with the title-bar region: the window inset
                     * minus the WebView's own top in window coordinates, never below 0. It is 0 when the bar is above the WebView and
                     * the full inset when the WebView is under a transparent bar, for any page or stage that shows the WebView. Do not
                     * push max(page, window): with the bar above the WebView that adds the inset a second time. Unknown (not in a
                     * window yet) = no push; the chrome pass of the present pushes. */
                    double overlap = macTitlebarOverlap(_webView?.Handler?.PlatformView as UIKit.UIView);
                    if (overlap != lastMacTitlebarInset)
                    {
                        lastMacTitlebarInset = overlap;
                        Logging.info("[M6] mac safe-area top=" + macTop + " window=" + winTop + " overlap=" + overlap);
                    }
                    macTop = overlap;
                    if (macTop >= 0 && macTop < 1000)
                    {
                        Utils.sendUiCommand(this, "setInsetTop", Math.Round(macTop, 2).ToString(System.Globalization.CultureInfo.InvariantCulture));
                    }
                }
                catch (Exception e) { Logging.warn("[M6] mac safe-area read failed: " + e.GetType().Name); }
            }
#endif
#if ANDROID
            /* Paint the system-bar strip for this page. The strip is the background of the activity's root (both bars are
             * transparent) and is one for the whole process. The bottom takes the page surface, the top takes
             * systemBarSurfaceColorString (a page can differ per tab). A page that does not own the strip (the blank spare chat
             * page loads while the user looks at another page) must not paint it; all below this test is page-local and runs
             * for it too. The diagnostic line names this path ("pageChrome:<type>"); repaintSystemBars is the other path. */
            if (ownsSystemBarStrip)
            {
                SPIXI.Meta.SLockDiag.barsRepainted("pageChrome:" + GetType().Name,
                    liveSurfaceColorString(), systemBarSurfaceColorString());
                SPlatformUtils.setEdgeToEdge(liveSurfaceColorString(), systemBarSurfaceColorString());
            }

            /* Full bleed: the activity does not pad the root at the top, so a shell paints its own chrome under the status bar
             * and gets the insets as values (the *SL{AndroidInsetTop} carrier on the first frame, then the pushes below). A page
             * with no generated content (MiniAppPage: third-party content is never asked to handle an inset) keeps native
             * padding on all four sides instead. */
            if (!hasGeneratedContent)
            {
                // BottomInsetDip is the constant of the navigation bar (the keyboard does not change it): with the keyboard up the
                // root pads (keyboard − bar) and this pads the bar, so the page ends at the keyboard in both states. The values are
                // those of this chrome pass: a mini app that is turned in place keeps them until its next pass.
                this.Padding = new Thickness(MainActivity.LeftInsetDip, MainActivity.TopInsetDip, MainActivity.RightInsetDip, MainActivity.BottomInsetDip);
            }
            else
            {
                this.Padding = new Thickness(0);
                /* The carrier is filled in at generatePage, so a document that is already open keeps an old value. Push the value
                 * of now at every chrome pass. Only a page with a shell comes here (each shell defines setInsetTop). A change
                 * while the page is on screen is pushed live by the insets listener (MainActivity.publishTopInset); this pass is
                 * for a document that was not live at the change. */
                Utils.sendUiCommand(this, "setInsetTop",
                    MainActivity.TopInsetDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture));
                // The bottom inset in the same pass; the live keyboard edge is pushed by the insets listener.
                Utils.sendUiCommand(this, "setInsetBottom",
                    MainActivity.BottomInsetDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture));
                // The side insets too: a document that was built between two live pushes otherwise keeps its carrier values.
                Utils.sendUiCommand(this, "setInsetSides",
                    MainActivity.LeftInsetDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture),
                    MainActivity.RightInsetDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture));
            }
            this.BackgroundColor = pageSurfaceColor;
#endif
        }

        private async Task<bool> checkIfPageLoaded()
        {
            if (_webView == null)
                return false;

            applyPlatformPageChrome();

            var tcs = new TaskCompletionSource<string>();
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    if (_webView == null)
                        return;
                    var result = await _webView.EvaluateJavaScriptAsync("document.readyState");
                    tcs.TrySetResult(result);
                }
                catch (Exception ex)
                {
                    tcs.TrySetException(ex);
                }
            });
            return (await tcs.Task)?.Trim('\"') == "complete";
        }

        /* ————— "Load, then move" ——————————————————————————————————————————————————————
         * pushPageLoaded() keeps the user on the current screen while the WebView of the new page loads unseen (staged in
         * the current page's Grid at Opacity 0 and InputTransparent). The page is shown when its shell sends ixian:onload,
         * or at the timeout as it is then (presentPreload). A staging failure falls back to a plain PushAsync.
         * SECURITY (SECURITY.md §1): the staged page keeps its OWN WebView, JS context and bridge handlers; only the native
         * view tree hosts it for a time. A staging that is abandoned Dispose()s the page: no hidden WebView stays alive. */

        private class PreloadOp
        {
            public SpixiContentPage host;
            public SpixiContentPage target;
            public ContentView stage;
            public View targetContent;
            public Grid hostGrid;
            // Set when the staged page gives up (popPageAsync) AFTER the present was already claimed (by the timeout, say):
            // the present path then drops the page instead of showing a dead screen.
            public volatile bool abandoned = false;
            // Overlay: present = make the staged view VISIBLE in the host's Grid (no PushAsync, no new parent). tag lets a
            // new overlay REPLACE a shown one with the same tag (a switch of chats); column keeps the overlay in one grid
            // column (the desktop pane).
            public bool overlayMode = false;
            // Present as a MODAL push on the root navigation (the lock screen), so that it covers overlays and pushed pages.
            public bool modalMode = false;
            public string? tag = null;
            public int column = -1;
            // Chained navigation (AppNew → AppDetails): the page to close only AFTER this one is visible.
            public SpixiContentPage? replaces = null;
            // Close PARKS this overlay (hidden, its WebView kept alive in the host grid); representParkedOverlay shows it
            // again at once. Set only by HomePage's Account push in narrow mode. Parking changes WHEN the page is torn down,
            // never what it can reach: the page keeps its own WebView and JS context.
            public bool parkOnClose = false;
            // The op is staged as usual, but on load it is PARKED (hidden, WebView alive, data pushed) instead of shown, in
            // the slot that parkOnClose fills: the first open is then already the fast path of representParkedOverlay.
            public bool parkOnLoad = false;
            // Which navigation this op is, for the test "the same one again?": a second tap on the SAME row lets the load
            // finish, a tap on ANOTHER row wins. null never matches null.
            public string? navKey = null;
            // presentPreload waits this long before the present, so that the shell can paint the data that its onload handler
            // pushed. A page that wants its skeleton to be seen asks for 0.
            public int revealDelayMs = 120;
            /* The shell's answer "painted". presentPreload waits for this or for revealDelayMs, whichever is first: the timer
             * is the upper limit, and a shell that never answers waits as long as the timer says.
             * RunContinuationsAsynchronously: the completion comes on the WebView's navigating callback, and the present must
             * not continue on that callback's stack. */
            public readonly TaskCompletionSource<bool> painted =
                new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            // Slide in from the trailing edge instead of a change of opacity.
            public bool slideIn = false;
            /* Android only, the spare chat page that was started before. At present the stage is shown at once but with
             * TRANSPARENT grounds, so the page under it stays visible until the chat WebView has drawn (a limited wait); then
             * the grounds come back and the stage takes input. */
            public bool holdUntilDrawn = false;
            /* A HELD chat → chat swap closes the old chat(s) only at the release of the hold (main thread): the old chat stays
             * visible under the new one's transparent grounds until the new chat has drawn. Null = not a held swap. */
            public List<PreloadOp>? deferredStale = null;
            // True while a held swap keeps this (old) chat visible with no input: its OWN hold release must not give it input
            // again under the new chat. Main thread.
            public bool swappedOut = false;
            /* The Developer mode "Overlay container: None": this stage was made input-LIVE with no container, and its
             * InputTransparent never changes (a change adds or removes the WrapperView, which gives the WebView a new parent).
             * Android, dev mode, overlays that are not held and not parked. Main thread. */
            public bool inputFixed = false;
            public string containerWord = "";   // clip | shadow | none (Android overlay stages), "" elsewhere; for the [P1] present line
            /* On a HELD chat → chat swap, the chat info that goes with it: it stays visible (no input, swappedOut) above the old
             * chat and closes with it when the new chat's grounds come back (settleRider). settleRider takes the reference
             * (sets it null); riderHook keeps it for the close hook of closeOverlay. */
            public PreloadOp? rider = null;
            public PreloadOp? riderHook = null;
            // True on the rider while THIS op's onOverlayClosed runs: HomePage's "a closed chat closes its info panes" then
            // leaves the rider to settleRider. Main thread.
            public bool keepThroughHook = false;
            // True while setHoldGrounds keeps the grounds TRANSPARENT (main thread): a theme sweep then leaves them alone
            // (recolourStagedGrounds); the release paints the pageSurfaceColor of that moment.
            public bool groundsHeld = false;
            // Counted up by every hold of this stage (main thread): an action that the release of an OLDER hold deferred is
            // skipped when a newer hold has started (S11ChatRules.deferredOwns).
            public int holdSeq = 0;
            /* Android: while a hold keeps this stage without input, a transparent sibling just under it in hostGrid takes the
             * taps, so that they do not reach the page below. Removed where the stage gets input, on close, on swap-out, and by
             * a timer (dropHoldShield). Main thread. */
            public View? holdShield = null;
            public volatile bool closing = false;   // set at the top of closeOverlay
            // The inset that this stage was staged with (the rail strip for the Account pane; zero for every other op). A page
            // that is opened FROM this overlay takes the same geometry and covers its opener exactly (getOverlayStageMargin).
            // Read under preloadLock, never from the stage's Margin property (a UI read from a background thread).
            public Thickness stageMargin = default;
            public long p1Start = P1Perf.now();   // [P1] diagnostic, temporary: the clock of the open (reset at a spare attach)
            public void p1Mark() { p1Start = P1Perf.now(); }   // [P1] diagnostic, temporary
            public bool p1FromSpare = false;   // [P1] diagnostic, temporary: this op is a SPARE chat open (pushSpareChat took it)
            public void p1MarkSpare() { p1Start = P1Perf.now(); p1FromSpare = true; }   // [P1] diagnostic, temporary: p1Mark and the spare flag
            private int done = 0;

            public PreloadOp(SpixiContentPage host, SpixiContentPage target, ContentView stage, View targetContent, Grid hostGrid)
            {
                this.host = host;
                this.target = target;
                this.stage = stage;
                this.targetContent = targetContent;
                this.hostGrid = hostGrid;
                /* Give the target its own paint gate. The page cannot look the op up when its signal comes: activePreload can hold
                 * ANOTHER navigation by then, and the overlay stack is keyed by tag. Set here, in the constructor, so that every
                 * place that builds an op has it. Not cleared later, on purpose: to complete a TCS that nobody awaits does
                 * nothing, and a later push replaces the reference. */
                target.pendingPaint = painted;
            }

            public bool tryFinish()
            {
                return Interlocked.Exchange(ref done, 1) == 0;
            }
        }

        // The paint gate of the navigation that holds for THIS page now, or null. Written only by the PreloadOp
        // constructor; completed only by onPaintedSignal.
        private volatile TaskCompletionSource<bool>? pendingPaint = null;

        /** The shell reports its first committed paint (ixian:painted): end the hold of this page's present early (see
         *  PreloadOp.painted). A page with no hold has a null gate, so the word is safe to take from every shell; it has no
         *  argument, and a repeat does nothing (TrySetResult). Mini apps are out twice: the caller in onNavigatingGlobal
         *  tests hasGeneratedContent, and MiniAppPage is never pushed through pushPageLoaded. SingleChatPage overrides
         *  this: it asks for revealDelayMs 0 and has its own reveal. */
        protected virtual void onPaintedSignal()
        {
            TaskCompletionSource<bool>? gate = pendingPaint;
            if (gate != null)
            {
                gate.TrySetResult(true);
            }
            // A hold that waits for THIS page's paint answer (to the paintAck push that it sent when the stage was shown)
            // gets it here. Null = nothing waits.
            Action? ack = holdPaintAck;
            if (ack != null)
            {
                try { ack(); } catch (Exception) { }
            }
        }

        /** Set by the Android hold while it waits for this page's ixian:painted answer; cleared when the hold ends. Main
         *  thread (the navigating callback and the frame loop). */
        internal volatile Action? holdPaintAck = null;

        private static readonly object preloadLock = new object();
        private static PreloadOp? activePreload = null;
        /* Counted up (under preloadLock) by every navigation that takes the staging slot (a pushPageLoaded that is not the
         * background park, a pushModalLoaded, a spare take) and by a cancel with no new run (the user or the app left). A
         * cold run that cancelTakenWarmingSpare hands to the main thread stands only while the value is unchanged
         * (OpenPerfRules.coldRerunStands). */
        private static long navSeq = 0;
#if MACCATALYST
        private static double lastMacTitlebarInset = -2;   // the diagnostic above logs on a change (-1 = "not in a window" is a real value)

        /* How far `view` reaches UP INTO the window's title-bar inset: window.SafeAreaInsets.Top minus the view's top edge
         * in window coordinates, never below 0. -1 when the view is not in a window (staged off-screen): the caller must
         * not guess. One helper for the shells' inset push and for the place of the call card (CallPage). */
        internal static double macTitlebarOverlap(UIKit.UIView? view)
        {
            try
            {
                var w = view?.Window;
                if (view == null || w == null)
                {
                    return -1;
                }
                double originY = (double)view.ConvertPointToView(CoreGraphics.CGPoint.Empty, null).Y;
                return Math.Round(Math.Max(0, (double)w.SafeAreaInsets.Top - originY), 2);
            }
            catch (Exception)
            {
                return -1;
            }
        }
#endif
        private static bool preloadPending = false;   // reserved between the tap and staging

        /* The staging window of a lock can open BEFORE activePreload is set: pushModalLoaded reserves, and when its caller
         * is not on the main thread the staging block runs on a later dispatcher turn (on the main thread it runs at
         * once). This stamp makes isLockStaging() true for that time too, so that no second lock and no call surface is
         * presented over a lock that is on its way. The stamp has an age limit as well as its clears: every exit of
         * pushModalLoaded clears it, and a block that never ran must not hold isLockStaging() true for the session. */
        private static bool lockPreloadPending = false;
        // Monotonic: Environment.TickCount64 (ms) at the reservation, so a change of the wall clock cannot change the
        // window. Read only as an age.
        private static long lockPreloadPendingAt = 0;
        private const double LOCK_PRELOAD_PENDING_MAX_SECONDS = 5;

        /* ————— Overlay navigation ———————————————————————————————————————————————————————
         * WinUI paints the surface of a WebView2 again each time the view is attached to the tree (a pushed page, a pop, a
         * pane that moves): an empty frame. So a redesigned screen is not pushed: it loads unseen in the HOST page's Grid
         * and is then made VISIBLE; on close it is removed and Disposed. HomePage registers as the host; when the host is
         * not the top of the native stack, the fallback is load-then-PushAsync. SECURITY (SECURITY.md §1): each overlay
         * keeps its OWN WebView, JS context and bridge; nothing is merged into a shared document. */

        private static SpixiContentPage? overlayHost = null;
        private static readonly List<PreloadOp> overlayStack = new List<PreloadOp>();

        // A modal-mode op (the lock) that was SHOWN IN PLACE instead of pushed. Kept out of overlayStack on purpose:
        // closeTopOverlay and back must never close a lock; only closeModalOverlay does, from the lock's own auth paths.
        private static PreloadOp? modalOverlayOp = null;

        // The ONE parked overlay (closed, its WebView kept alive). Kept out of overlayStack on purpose: for every reader
        // (getOverlayPages, closeTopOverlay, back, the exit sweeps) a parked page is CLOSED; only representParkedOverlay
        // shows it again. One slot: one warm WebView is the memory cost that was accepted.
        private static PreloadOp? parkedOverlay = null;

        /* ————— The privacy shield ———————————————————————————————————————————————————————
         * A synchronous opaque cover over the pages, in two cases: with the app lock on, for the whole time in the
         * background (App.OnSleep; not on Windows); and while a lock is on its way (its WebView is staged hidden and is
         * presented only when lock.html is ready). The order for a lock: shield first, stage behind it, present. Do not
         * present the lock with a plain modal push instead: it would show before its shell is ready. The shield has the
         * lock's ground colour and takes all taps. Z order: above the native call surface, below the lock's own stage. */
        private const string PRIVACY_SHIELD_COLOR = "#13171b";
        private static readonly List<(Grid grid, ContentView view)> privacyShields = new List<(Grid, ContentView)>();

        // Generation guard. A delayed release does not run while the app is in the background, so it can land just after
        // OnResume armed the shield again, and would take down the live one. Each arm counts up; a callback with another
        // number is stale.
        private static int privacyShieldGeneration = 0;
        // true when the shield was raised for a lock at RESUME (a lock is expected to come); false for the OnSleep cover,
        // which stays for the whole time in the background.
        private static bool privacyShieldForeground = false;
        /* How many times the drop put an entry BACK and armed a new timed release for it. A cover that does not leave the
         * tree is tried again, but not for the life of the process. Reset when a new cover is raised: the limit is per
         * cover cycle. */
        private static int privacyShieldPutBacks = 0;
        private const int PRIVACY_SHIELD_MAX_PUT_BACKS = 3;

        /** Cover every visible surface, synchronously. ADDITIVE — safe to call again. */
        public static void showPrivacyShield(bool expectingLock = false)
        {
            if (expectingLock) privacyShieldForeground = true;
            privacyShieldPutBacks = 0;   // a new cover cycle
            try
            {
                // Additive: every call scans again and covers each grid that has no cover yet, so that a surface that was made
                // after the first call (a modal page that came while the app was in the background) gets a cover too.
                NavigationPage? nav = Application.Current?.MainPage as NavigationPage;
                if (nav == null)
                {
                    armPrivacyShieldSafety();   // keep any live shield's belt fresh
                    return;
                }

                // Every resume shape, not just Chats: the page on top of the navigation
                // stack (an open conversation is an OVERLAY inside it, so its host grid
                // is the same grid), the registered overlay host, and — because the
                // ModalStack sits ABOVE the page tree and a page-grid cover can never
                // reach it — the top modal page as well.
                List<Page> targets = new List<Page>();
                Page? top = nav.Navigation.NavigationStack.LastOrDefault();
                if (top != null) targets.Add(top);
                SpixiContentPage? oh;
                lock (preloadLock) { oh = overlayHost; }
                if (oh != null && !targets.Contains(oh)) targets.Add(oh);
                foreach (Page m in nav.Navigation.ModalStack)
                {
                    if (!targets.Contains(m)) targets.Add(m);
                }

                foreach (Page page in targets)
                {
                    // NEVER cover a lock: the walk of the ModalStack reaches a LockPage that was presented as a modal page, and a
                    // cover on it would hide the password field.
                    if (page is LockPage) continue;
                    Grid? grid = (page as ContentPage)?.Content as Grid;
                    if (grid == null) continue;
                    if (privacyShields.Exists(sh => sh.grid == grid)) continue;   // already covered
                    ContentView view = new ContentView
                    {
                        BackgroundColor = Color.FromArgb(PRIVACY_SHIELD_COLOR),
                        Opacity = 1,
                        InputTransparent = false,
                        CascadeInputTransparent = false,   // as the lock stage
                        ZIndex = (CallPage.Z_CALL_SURFACE * 2) - 1,
                    };
                    if (grid.ColumnDefinitions.Count > 1) Grid.SetColumnSpan(view, grid.ColumnDefinitions.Count);
                    if (grid.RowDefinitions.Count > 1) Grid.SetRowSpan(view, grid.RowDefinitions.Count);
                    grid.Children.Add(view);
                    privacyShields.Add((grid, view));
                }
                armPrivacyShieldSafety();
                if (expectingLock) syncKeyCover();   // a cover that waits for a lock stops the keys too
            }
            catch (Exception ex)
            {
                Logging.error("showPrivacyShield failed: " + ex);
                try { hidePrivacyShield(); } catch { }
            }
        }

        /* Belt: a shield never outlives its reason and strands an UNLOCKED app behind an opaque view. */
        private static void armPrivacyShieldSafety()
        {
            int gen = ++privacyShieldGeneration;
            Task.Delay(8000).ContinueWith(_ =>
            {
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    if (gen != privacyShieldGeneration) return;   // stale arm — the live shield is not ours to drop
                    if (privacyShields.Count == 0) return;
                    if (!App.isInForeground) { armPrivacyShieldSafety(); return; }   // the app is away: OnResume hides the cover or raises it for a lock; this looks again, so a return that did neither (a throw) is still mended
                    // Never while the app counts as locked: the cover stays, the app tries to show the lock again (holdLockCover), and this looks again.
                    if ((Application.Current as App)?.holdLockCover() == true) { armPrivacyShieldSafety(); return; }
                    // Only a cover that was raised FOR A LOCK means "the lock never presented".
                    if (privacyShieldForeground)
                    {
                        Logging.warn("Privacy shield safety release — the lock never presented.");
                    }
                    hidePrivacyShield();
                });
            });
        }

        /** Is anything covered now? Read by App.sweepStrandedCover. It looks in the VIEW TREE for each entry of the list:
         *  an entry whose view has left the tree is not a cover. Limit: it sees only the covers that the list knows.
         *  hidePrivacyShield clears the list BEFORE the removal runs and puts an entry back when its view is still in the
         *  tree; the two halves together make this answer true. Do not move the Clear() into the drop: showPrivacyShield
         *  skips a grid that the list reports as covered, so a new cover would not be made while the drop is queued. */
        public static bool hasPrivacyShield()
        {
            try
            {
                foreach ((Grid grid, ContentView view) in privacyShields)
                {
                    if (grid.Children.Contains(view))
                    {
                        return true;
                    }
                }
                return false;
            }
            catch (Exception ex)
            {
                // A read must never throw into the caller. Fall back to the answer of the list.
                Logging.warn("hasPrivacyShield: " + ex);
                return privacyShields.Count > 0;
            }
        }

        /** Uncover. Safe to call when nothing is covered. */
        public static void hidePrivacyShield()
        {
            privacyShieldGeneration++;   // invalidate any armed safety release
            privacyShieldForeground = false;
            if (privacyShields.Count == 0)
            {
                return;
            }
            List<(Grid grid, ContentView view)> shields = new List<(Grid, ContentView)>(privacyShields);
            privacyShields.Clear();
            /* Removing a child is a UI operation. The callers are on the main thread, but a platform callback (biometrics) can
             * come on another thread, and a throw here would leave the cover until the timed release. On the main thread the
             * drop runs here, at once, so a hide and a show keep their order; from another thread it goes to the main thread. */
            Action drop = () =>
            {
                bool putBack = false;
                foreach ((Grid grid, ContentView view) in shields)
                {
                    try { grid.Children.Remove(view); }
                    catch (Exception ex)
                    {
                        Logging.error("hidePrivacyShield: the cover removal threw: " + ex);
                    }
                    // Ask the TREE, do not trust the throw: Remove can also return with no throw and leave the child in place. An
                    // entry whose view is still in the tree goes back into the list, so that hasPrivacyShield still reports it.
                    bool stillThere;
                    try { stillThere = grid.Children.Contains(view); }
                    catch (Exception ex)
                    {
                        Logging.warn("hidePrivacyShield: the tree check threw: " + ex);
                        stillThere = true;   // fail toward "still covered": that is the reportable state
                    }
                    if (!stillThere)
                    {
                        continue;
                    }
                    if (!privacyShields.Exists(sh => sh.view == view))
                    {
                        privacyShields.Add((grid, view));
                    }
                    putBack = true;
                }
                syncKeyCover();   // uncovered: a lock shown in place takes the focus, or the page gets it back
                // Arm a new timed release for an entry that was put back: this method counted the generation up at its start,
                // which made the armed release stale. The limit stops a Remove that always fails from arming for ever.
                if (!putBack)
                {
                    return;
                }
                if (privacyShieldPutBacks < PRIVACY_SHIELD_MAX_PUT_BACKS)
                {
                    privacyShieldPutBacks++;
                    Logging.error("hidePrivacyShield: the cover did not leave the tree. Retry "
                        + privacyShieldPutBacks + " of " + PRIVACY_SHIELD_MAX_PUT_BACKS + " armed.");
                    armPrivacyShieldSafety();
                }
                else
                {
                    Logging.error("hidePrivacyShield: the cover will not leave the tree and the retry budget is spent.");
                }
            };
            if (MainThread.IsMainThread) drop();
            else MainThread.BeginInvokeOnMainThread(drop);
        }

        /** The parked page (or null) — HomePage checks the type + mode before re-presenting. */
        public static SpixiContentPage? getParkedOverlay()
        {
            lock (preloadLock)
            {
                return parkedOverlay?.target;
            }
        }

        /** Dispose the parked overlay (mode mismatch / teardown paths). Safe when none. */
        public static void disposeParkedOverlay()
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                op = parkedOverlay;
                parkedOverlay = null;
            }
            if (op == null)
            {
                return;
            }
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    op.hostGrid.Children.Remove(op.stage);
                    op.stage.Content = null;
                    op.target.Content = op.targetContent;   // reattach for a clean Dispose
                    op.target.Dispose();
                }
                catch (Exception ex)
                {
                    Logging.warn("disposeParkedOverlay: " + ex);
                }
            });
        }

        /** Show the parked overlay again in place: no construction, no WebView start, no new flush of data. It returns
         *  false (the caller then builds a new page, after disposeParkedOverlay()) unless the parked page is `target` and
         *  all of these hold, in this order:
         *    · no lock is shown in place and no lock cover waits;
         *    · overlay mode holds (the host is registered AND is the top of the native stack);
         *    · no other overlay is open: the parked stage kept its old place among the host grid's children, so under a
         *      newer stage it would not be visible. */
        public static bool representParkedOverlay(SpixiContentPage target)
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                op = parkedOverlay;
                if (op == null || op.target != target)
                {
                    return false;
                }
                if (lockCoverWaits() || modalOverlayOp != null)
                {
                    return false;   // fail closed: a lock is up or on its way
                }
                bool overlayModeHolds = overlayHost != null
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == overlayHost
                    && op.host == overlayHost;
                if (!overlayModeHolds || overlayStack.Count > 0)
                {
                    return false;
                }
                parkedOverlay = null;
                // An op that is shown again is not closing any more. If the flag stayed set, its next slide-in would skip the
                // reset of TranslationX in the `finally` of slideStageIn.
                op.closing = false;
                overlayStack.Add(op);
                op.p1Mark();   // [P1] diagnostic, temporary: the clock of a re-present starts here
            }
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    // The shell's exit latch fires one time and was made for a page that dies on pop: a document that is shown
                    // again still has it set, and would stop every render and every exit word. The onRepresented push resets the
                    // latch and paints; it is in the WebView's queue BEFORE the stage becomes visible. The page's own pushes
                    // (onRepresentedNative) go out first, so that the render of onRepresented already reads the new values.
                    try { op.target.onRepresentedNative(); }
                    catch (Exception ex) { Logging.warn("onRepresentedNative: " + ex.GetType().Name); }
                    Utils.sendUiCommand(op.target, "onRepresented");
                    /* No input through the reveal, on this path too. Three places give the input back, and all three must stay, or
                     * the stage never takes input again: the no-slide branch of revealStage (at once), liftStageInput (after
                     * SlideInputDeadMs) and the `finally` of slideStageIn (at the end and on an abort). The path of a new present
                     * sets the same flag; the two must change together. Without the flag the new stage can be hit while it is still
                     * almost transparent. */
                    op.stage.InputTransparent = true;
                    // The same reveal helper as a new present (the slide included), so that the two paths cannot differ.
                    revealStage(op);
                    p1Present(op, true);   // [P1] diagnostic, temporary: the parked re-present
                    /* A chrome pass, as a new present gets while it loads: the parked page loaded long before, and on Android the
                     * glyphs of the system bars would keep the answer of the screen before. This page is the visible one now, so
                     * it is correct that it paints the one pair of bars. */
                    try
                    {
                        op.target.applyPlatformPageChrome();
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("representParkedOverlay chrome: " + ex.GetType().Name);
                    }
                    try
                    {
                        op.host.onOverlayPresented(op.target);
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("representParkedOverlay onOverlayPresented: " + ex.GetType().Name);
                    }
                    // As the overlay present does: an overlay never gets OnAppearing, and this page did not run onLoad now.
                    try
                    {
                        UIHelpers.refreshAppRequests = true;
#if IOS
                        op.target.attachKeyboardInsetObserver();   // idempotent
#endif
                        op.target.updateScreen();
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("representParkedOverlay updateScreen: " + ex.GetType().Name);
                    }
                }
                catch (Exception ex)
                {
                    // The present failed: tear the warm page down (stage out of the grid, content attached again, Dispose), so
                    // that the NEXT tap builds a new page.
                    Logging.error("representParkedOverlay failed: " + ex.GetType().Name);
                    lock (preloadLock)
                    {
                        overlayStack.RemoveAll(o => o == op);
                    }
                    try
                    {
                        op.hostGrid.Children.Remove(op.stage);
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;
                    }
                    catch { }
                    try { op.target.Dispose(); } catch { }
                }
            });
            return true;
        }

        /* ————— The spare chat page ——————————————————————————————————————————————————————
         * A SingleChatPage with NO friend: its WebView is staged hidden in the host grid and its shell has started, so
         * that a tap on a chat does not wait for the WebView and the document. On the tap, HomePage.onChat attaches the
         * friend (SingleChatPage.attach) and pushSpareChat presents the SAME stage through the overlay path of a new chat.
         * It is used one time and closes as every chat does. State: warming → ready (spareShellBooted) → taken by
         * pushSpareChat → in use (activePreload, then overlayStack) → closed. A spare that does not start is dropped. */
        /* While it warms and waits, the spare is in NO collection (not activePreload, overlayStack or parkedOverlay): it
         * blocks no navigation and no lock, and no sweep sees it (Utils.getChatPages and UIHelpers.getLiveShellPages also
         * skip a chat page with no friend). So each change that a sweep pushes to the live pages, or that generatePage
         * writes into a document (theme, language, a reload of all pages, the developer mode), DROPS the spare
         * (dropSpareChat); a new change of that kind must drop it too. SECURITY (SECURITY.md §1): the spare has its own
         * WebView and JS context; while blank it gets only the insets, and its page drops every word but ixian:onload. */
        private static PreloadOp? spareChatOp = null;
        private const int SPARE_CHAT_WARM_TIMEOUT_MS = 6000;

        /** Fixed-word reasons for `[CDPERF] chat attach spare=0 why=…` (temporary stamp). */
        public const string SPARE_WHY_NONE = "none";
        public const string SPARE_WHY_WARMING = "warming";
        public const string SPARE_WHY_LOCK = "lock";
        public const string SPARE_WHY_STAGING = "staging";
        public const string SPARE_WHY_HOST = "host";
        public const string SPARE_WHY_ORDER = "order";
        public const string SPARE_WHY_ATTACH = "attach";

        /** True while a spare exists (WARMING or READY). Read-only; HomePage's warm trigger
         *  asks it before constructing a page it would only have to dispose. */
        public static bool hasSpareChat()
        {
            lock (preloadLock) { return spareChatOp != null; }
        }

        /* With the switch SpareRearm: a drop whose word arms again (SpareRearmRules.rearmsAfterDrop) leaves the spare
         * ARMED, and HomePage takes it at its next chats flush (takeSpareRearm). The words `stop` and `lowmem` cancel it.
         * Both bools under preloadLock. */
        private static bool spareRearmPending = false;
        private static bool spareRearmFlushAsked = false;

        /** HomePage's 2 s tick: true = raise ONE chats flush for a pending re-arm (never while a lock is up or staging,
         *  never in the background). isLockStaging takes preloadLock too: the same Monitor, entered again. */
        public static bool askSpareRearmFlush(bool appLockUp)
        {
            lock (preloadLock)
            {
                if (!SpareRearmRules.asksFlush(SpixiFlags.SpareRearm, spareRearmPending, spareRearmFlushAsked, appLockUp || modalOverlayOp != null || isLockStaging(), App.isInForeground))
                {
                    return false;
                }
                spareRearmFlushAsked = true;
                return true;
            }
        }

        /** HomePage's chats flush (and onResume): true = a pending re-arm is taken now (never while a lock is up or
         *  staging, never in the background: a take there would be lost to the `why=background` refusal; it waits for the
         *  next resume). A refused take clears the one flush ask, so the tick asks again when the lock or the background
         *  is gone. */
        public static bool takeSpareRearm(bool appLockUp)
        {
            lock (preloadLock)
            {
                if (!SpareRearmRules.takesRearm(SpixiFlags.SpareRearm, spareRearmPending, appLockUp || modalOverlayOp != null || isLockStaging(), App.isInForeground))
                {
                    spareRearmFlushAsked = false;
                    return false;
                }
                spareRearmPending = false;
                return true;
            }
        }

        /* With the switch WarmOnIdle, on Android: a hidden WebView starts only after WarmIdleRules.QuietMs with no touch
         * (all WebViews share ONE renderer thread there). Main thread only. */
        private static bool spareIdleRecheckPending = false;   // at most ONE pending re-check of the spare
#if ANDROID
        /* The time (Environment.TickCount64) of the last hidden start that passed the gate: ONE stamp for BOTH waiters
         * (HomePage's Account warm loop, and spareWaitsForInputIdle below), so that the gate puts them one after the
         * other (WarmIdleRules.StaggerMs). 0 = none yet. Written only by markHiddenBoot, only with the gate on. MAIN
         * THREAD ONLY: each waiter asks inputIdleWaitMs and stamps in ONE main-thread turn with no await between, and
         * that makes the test and the stamp atomic. */
        private static long lastHiddenBootMs = 0;
#endif

        /** ms until a hidden start is permitted (0 = now): the input has been idle for WarmIdleRules.QuietMs AND the last
         *  hidden start that passed the gate is WarmIdleRules.StaggerMs old (the longer wait counts). Android with the
         *  switch on only; every other case answers 0. Main thread (both stamps are written there). */
        public static long inputIdleWaitMs()
        {
#if ANDROID
            return WarmIdleRules.waitMs(SpixiFlags.WarmOnIdle, true, Environment.TickCount64, global::Spixi.MainActivity.lastTouchMs, lastHiddenBootMs);
#else
            return 0;
#endif
        }

        /** True = the idle gate applies here (Android with the switch ON). */
        public static bool inputIdleGates()
        {
#if ANDROID
            return WarmIdleRules.gates(SpixiFlags.WarmOnIdle, true);
#else
            return false;
#endif
        }

        /** A hidden start passed the gate NOW: stamp it, in the same main-thread turn as the gate's 0, so that the other
         *  waiter comes behind it. Gate off (switch off, or not Android): nothing. */
        public static void markHiddenBoot()
        {
#if ANDROID
            if (inputIdleGates())
            {
                lastHiddenBootMs = Environment.TickCount64;
            }
#endif
        }

        /** The first step of warmSpareChat. True = not idle yet, or the last hidden start is too new: ONE re-check is
         *  posted for the time that is left, and it enters the host's warm path again (onSpareIdleRecheck), so every
         *  refusal runs again then. False = go on; the start is stamped in this turn. A wait, never a way around a
         *  refusal. */
        private bool spareWaitsForInputIdle()
        {
            long waitMs = inputIdleWaitMs();
            if (waitMs <= 0)
            {
                // Stamped BEFORE the refusals of warmSpareChat: a refused warm can delay the Account warm one time.
                markHiddenBoot();   // the same turn as the 0
                return false;
            }
            if (spareIdleRecheckPending)
            {
                return true;
            }
            spareIdleRecheckPending = true;
            Task.Delay((int)waitMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
            {
                spareIdleRecheckPending = false;
                onSpareIdleRecheck();
            }));
            return true;
        }

        /** The quiet time passed: the host re-enters its warm path (HomePage: warmChatSpareNow, unless stopped). */
        protected virtual void onSpareIdleRecheck()
        {
        }

        /** Stage a BLANK SingleChatPage hidden in THIS host's grid and let its shell start. Main thread only. `column` is
         *  the column that a chat would take NOW (wide → 1, narrow → -1), so the attach does not resize the WebView (the
         *  mode is tested again at the attach). Every guard fails closed: false, nothing warmed, and ONE fixed-word line
         *  "[CDPERF] chat warm refused why=<word>". Before the construction: exists · lock · host (this page is not the
         *  registered host at the top of the native stack) · staging (a reservation that has no op yet) · chat (a
         *  conversation is open or staging) · grid. After it, the page is Disposed: content · race. */
        public bool warmSpareChat(Func<SingleChatPage> make, int column)
        {
            if (spareWaitsForInputIdle())   // the idle wait FIRST; its re-check runs every refusal below again
            {
                return false;
            }
            string? refused = null;
            bool besideChatPlacement = spareMayWarmBesideOpenChat(column);   // main thread: reads the host's layout
            lock (preloadLock)
            {
                if (spareChatOp != null) refused = "exists";
                else if (lockCoverWaits() || modalOverlayOp != null) refused = "lock";
                else if (!(overlayHost == this
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == this)) refused = "host";
                else if (preloadPending) refused = "staging";   // a reservation (chat, lock, pane) that has no op yet
                else if (OpenPerfRules.warmBesideOpenChat(besideChatPlacement, activePreload != null && activePreload.target is SingleChatPage))
                {
                    // Desktop, wide: warm BESIDE the open conversation (it does not close on a switch of chats, so the warm
                    // after a close never comes there). Still one spare (`exists` above), with its own WebView, used one time.
                }
                else if (overlayStack.Exists(o => o.target is SingleChatPage)
                    || (activePreload != null && activePreload.target is SingleChatPage)) refused = "chat";
            }
            Grid? hostGrid = this.Content as Grid;
            if (refused == null && hostGrid == null)
            {
                refused = "grid";
            }
            if (refused != null || hostGrid == null)   // the second test is for the compiler's flow: hostGrid is non-null below
            {
                Logging.info("[CDPERF] chat warm refused why=" + refused);   // [CDPERF] diagnostic, temporary
                return false;
            }
            SingleChatPage target;
            try
            {
                target = make();
            }
            catch (Exception ex)
            {
                Logging.warn("warmSpareChat: construction failed: " + ex.GetType().Name);
                return false;
            }
            View? targetContent = target.Content;
            if (targetContent == null)
            {
                try { target.Dispose(); } catch { }
                Logging.info("[CDPERF] chat warm refused why=content");   // [CDPERF] diagnostic, temporary
                return false;
            }
            ContentView stage = new ContentView
            {
                Opacity = 0,
                InputTransparent = true,
                CascadeInputTransparent = true,
                BackgroundColor = target.pageSurfaceColor,   // the backing while the WebView resizes, as every stage
            };
            PreloadOp op = new PreloadOp(this, target, stage, targetContent, hostGrid);
            op.overlayMode = true;          // the SAME presentation a fresh chat takes (presentPreload's overlay branch)
            op.tag = "chat";                // the same tag → the same-tag sweep, the same close-audit
            op.column = column;             // staged where it will present; re-homed at attach only if the mode changed
            op.revealDelayMs = 0;           // the chat presents on its own painted signal
            op.slideIn = false;             // the conversation never slides
#if ANDROID
            op.holdUntilDrawn = true;       // see PreloadOp.holdUntilDrawn
            /* On Android, a view whose InputTransparent changes gets a WrapperView container added or removed, and that
             * gives the WebView inside a new parent (a detach and an attach). A permanent container from the start
             * prevents it: see applyStageContainer. */
            op.containerWord = applyStageContainer(stage, true);
            /* No cascade: with CascadeInputTransparent the chat WEBVIEW's own InputTransparent would change at every reveal,
             * release and close, and each change gives the WebView a new parent: Chromium drops its frame and rasters again.
             * The stage's permanent WrapperView alone stops the touch while the stage has no input. */
            stage.CascadeInputTransparent = false;
#endif
            try
            {
                target.Content = null;
                stage.Content = targetContent;
                placeStage(stage, hostGrid, column);
                if (hostGrid.RowDefinitions.Count > 1)
                {
                    Grid.SetRowSpan(stage, hostGrid.RowDefinitions.Count);
                }
                lock (preloadLock)
                {
                    if (spareChatOp != null)
                    {
                        // A second warm raced this one between the guard and here. One spare.
                        target.Content = targetContent;
                        stage.Content = null;
                        try { target.Dispose(); } catch { }
                        Logging.info("[CDPERF] chat warm refused why=race");   // [CDPERF] diagnostic, temporary
                        return false;
                    }
                    spareChatOp = op;
                }
                hostGrid.Children.Add(stage);   // WebView gets a handler → starts loading
#if ANDROID
                stage.Handler?.UpdateValue(nameof(IView.Opacity));   // the first 0 onto the permanent wrapper too
#endif
            }
            catch (Exception ex)
            {
                Logging.warn("warmSpareChat: staging failed: " + ex.GetType().Name);
                lock (preloadLock) { if (spareChatOp == op) spareChatOp = null; }
                try { hostGrid.Children.Remove(stage); stage.Content = null; } catch { }
                try { target.Content = targetContent; } catch { }
                try { target.Dispose(); } catch { }
                return false;
            }
            Logging.info("[CDPERF] chat warm start");   // [CDPERF] diagnostic, temporary
            Task.Delay(SPARE_CHAT_WARM_TIMEOUT_MS).ContinueWith(_ =>
            {
                bool stillWarming;
                lock (preloadLock)
                {
                    stillWarming = spareChatOp == op && !(op.target is SingleChatPage s && s.spareShellBooted);
                }
                if (stillWarming)
                {
                    dropSpareChat("timeout");
                }
            });
            return true;
        }

        /** May a spare warm in `column` while a conversation is OPEN (never while one is staging)? The host answers from
         *  its own layout (HomePage: desktop and wide); every other page keeps the `chat` refusal. */
        protected virtual bool spareMayWarmBesideOpenChat(int column)
        {
            return false;
        }

        /** The column rule pushPageLoaded applies at stage time, as ONE home for the spare's
         *  two placements (warm, and the re-home at attach when the window mode changed). */
        private static void placeStage(ContentView stage, Grid hostGrid, int column)
        {
            if (column >= 0 && hostGrid.ColumnDefinitions.Count > column)
            {
                Grid.SetColumnSpan(stage, 1);
                Grid.SetColumn(stage, column);
            }
            else
            {
                Grid.SetColumn(stage, 0);
                if (hostGrid.ColumnDefinitions.Count > 1)
                {
                    Grid.SetColumnSpan(stage, hostGrid.ColumnDefinitions.Count);
                }
            }
        }

        /** Dispose the spare (warming or ready). Safe when none. `why` is a fixed word for the log, never user data; it
         *  also decides whether the spare is armed again (SpareRearmRules). A drop costs only the faster open. */
        public static void dropSpareChat(string why)
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                if (SpareRearmRules.rearmsAfterDrop(SpixiFlags.SpareRearm, why))   // armed again at the next chats flush
                {
                    spareRearmPending = true;
                    spareRearmFlushAsked = false;
                }
                else if (SpareRearmRules.clearsOnDrop(why))   // `stop` / `lowmem`: nothing re-arms
                {
                    spareRearmPending = false;
                }
                op = spareChatOp;
                spareChatOp = null;
            }
            cancelTakenWarmingSpare(why);   // a spare that was TAKEN while warming has left the slot: the same reasons drop it; `why` decides the cold re-run (OpenPerfRules.takenClaimRetries)
            if (op == null)
            {
                return;
            }
            Logging.info("[CDPERF] chat warm drop why=" + why);   // [CDPERF] diagnostic, temporary
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    op.hostGrid.Children.Remove(op.stage);
                    op.stage.Content = null;
                    op.target.Content = op.targetContent;   // reattach for a clean Dispose
                    op.target.Dispose();
                }
                catch (Exception ex)
                {
                    Logging.warn("dropSpareChat: " + ex.GetType().Name);
                }
            });
        }

        /* ————— Keep the spare over a short sleep (switch SpareKeepShortSleep, Android only) ————————————————————
         * App.OnSleep keeps a READY spare in its slot (no chat staging, app lock off, no lock up) instead of a drop. From
         * then it is UNPROVEN, and pushSpareChat treats it as no spare. App.OnResume: the limit first, then the proof,
         * POSTED so that it runs after OnResume's lock decisions: document.readyState on the spare's OWN WebView must
         * answer "complete" in SpareKeepRules.ProofDeadlineMs. Only the answer sets Proven; the timers only drop. Every
         * other drop still drops the spare. State under preloadLock; a spareKeepOp that left the slot = not kept. */
#if ANDROID
        private static PreloadOp? spareKeepOp = null;
        private static int spareKeepState = SpareKeepRules.None;
        private static long spareKeepAtTick = 0;
        private static DateTime spareKeepAtUtc = DateTime.MinValue;
        private static long spareKeepProofSeq = 0;

        /** App.OnSleep (Android, switch ON): true = the READY spare is KEPT (unproven); false = the caller drops it. */
        public static bool keepSpareAtSleep(bool lockEnabledOrUp)
        {
            bool lockUp = lockEnabledOrUp || isLockStaging();
            PreloadOp? kept;
            lock (preloadLock)
            {
                kept = spareChatOp;
                bool ready = kept != null && kept.target is SingleChatPage s && s.spareShellBooted;
                bool chatStaging = preloadPending || (activePreload != null && activePreload.target is SingleChatPage);
                int next = SpareKeepRules.atSleep(SpixiFlags.SpareKeepShortSleep, ready, chatStaging, lockUp || modalOverlayOp != null);
                if (next != SpareKeepRules.Kept || kept == null)
                {
                    spareKeepOp = null;
                    spareKeepState = SpareKeepRules.None;
                    return false;
                }
                spareKeepOp = kept;
                spareKeepState = SpareKeepRules.Kept;
                spareKeepAtTick = Environment.TickCount64;
                spareKeepAtUtc = DateTime.UtcNow;
                spareKeepProofSeq++;   // an answer of an older cycle's proof is void
            }
            // Best effort (may run late in the background): drops a spare that is still Kept and over the limit — never more.
            Task.Delay((int)SpareKeepRules.LimitMs).ContinueWith(_ => dropKeptSpareAtLimit(kept));
            return true;
        }

        /** App.OnResume (Android): the limit first (over → drop now), then the proof is POSTED to the main thread (through
         *  the pool: a real post, after OnResume's turn). */
        public static void spareKeepOnResume()
        {
            if (!SpixiFlags.SpareKeepShortSleep)
            {
                return;   // switch OFF: nothing is ever kept — the old path
            }
            PreloadOp? op;
            int next;
            lock (preloadLock)
            {
                op = spareKeepOp;
                if (op == null || spareKeepState != SpareKeepRules.Kept)
                {
                    return;
                }
                if (spareChatOp != op)
                {
                    spareKeepOp = null;   // it left the slot in the background (lowmem · host …): nothing to prove
                    spareKeepState = SpareKeepRules.None;
                    return;
                }
                next = SpareKeepRules.atResume(spareKeepState, spareKeepTickElapsedMs(), spareKeepWallElapsedMs());
                if (next == SpareKeepRules.Proving)
                {
                    spareKeepState = SpareKeepRules.Proving;
                }
            }
            if (next != SpareKeepRules.Proving)
            {
                dropKeptSpare(op);
                return;
            }
            /* A REAL post. App.OnResume runs on the main thread, where MainThread.BeginInvokeOnMainThread runs the action
             * INLINE: the proof would start at the top of OnResume, before its lock decisions. Through the pool first
             * (Task.Run), the post to the main thread is real: the proof runs after OnResume's turn. */
            _ = Task.Run(() => MainThread.BeginInvokeOnMainThread(() => startSpareKeepProof(op)));
        }

        /** A kept spare that is not Proven is dropped here (true → the caller answers `none` and opens cold). */
        private static bool dropSpareIfKeptUnproven()
        {
            if (!SpixiFlags.SpareKeepShortSleep)
            {
                return false;   // switch OFF: nothing is ever kept — the old path
            }
            PreloadOp? op;
            lock (preloadLock)
            {
                op = spareChatOp;
                if (op == null || spareKeepOp != op)
                {
                    return false;   // not a kept spare
                }
                if (SpareKeepRules.claimable(true, spareKeepState))
                {
                    spareKeepOp = null;   // Proven: from here a normal READY spare
                    spareKeepState = SpareKeepRules.None;
                    return false;
                }
            }
            dropKeptSpare(op);
            return true;
        }

        private static void startSpareKeepProof(PreloadOp op)
        {
            bool lockUp = appLockUpForSpareKeep() || isLockStaging();
            WebView? wv;
            long seq;
            int next;
            lock (preloadLock)
            {
                if (spareKeepOp != op || spareChatOp != op || spareKeepState != SpareKeepRules.Proving)
                {
                    return;   // dropped or settled meanwhile
                }
                next = SpareKeepRules.atProofStart(spareKeepState, lockUp || modalOverlayOp != null);
                wv = op.target._webView;
                seq = ++spareKeepProofSeq;
            }
            if (next != SpareKeepRules.Proving || wv == null)
            {
                dropKeptSpare(op);
                return;
            }
            long t0 = Environment.TickCount64;
            try
            {
                var answer = wv.EvaluateJavaScriptAsync("document.readyState");   // the spare's OWN WebView; reads one word, writes nothing
                Task.Delay((int)SpareKeepRules.ProofDeadlineMs).ContinueWith(_ => finishSpareKeepProof(op, seq, null, t0));   // the deadline: can only drop
                answer.ContinueWith(t => finishSpareKeepProof(op, seq, t.Status == TaskStatus.RanToCompletion ? t.Result : null, t0));
            }
            catch (Exception)
            {
                dropKeptSpare(op);
            }
        }

        /** The answer or the deadline, whichever comes first (any thread); the second finds the state settled. */
        private static void finishSpareKeepProof(PreloadOp op, long seq, string? answer, long t0)
        {
            long elapsedMs = Environment.TickCount64 - t0;
            bool lockUp = appLockUpForSpareKeep() || isLockStaging();
            lock (preloadLock)
            {
                if (seq != spareKeepProofSeq || spareKeepOp != op || spareKeepState != SpareKeepRules.Proving)
                {
                    return;
                }
                if (spareChatOp != op)
                {
                    spareKeepOp = null;
                    spareKeepState = SpareKeepRules.None;
                    return;
                }
                int next = SpareKeepRules.afterProof(spareKeepState, answer, elapsedMs, lockUp || modalOverlayOp != null);
                spareKeepState = next;
                if (next == SpareKeepRules.Proven)
                {
                    return;   // the ONLY way to Proven: an answer inside the deadline
                }
            }
            dropKeptSpare(op);
        }

        private static void dropKeptSpareAtLimit(PreloadOp? op)
        {
            lock (preloadLock)
            {
                if (op == null || spareKeepOp != op)
                {
                    return;
                }
                if (SpareKeepRules.atLimitTimer(spareKeepState, spareKeepTickElapsedMs(), spareKeepWallElapsedMs()) != SpareKeepRules.Dropped)
                {
                    return;   // within the limit (a newer keep re-stamped it), or the return has taken over
                }
            }
            dropKeptSpare(op);
        }

        /** The ONE drop of a kept spare (with the word `sleep`). It marks the spare Dropped first (never claimable in
         *  between), drops it only while it is still the kept spare in the slot, then forgets it. */
        private static void dropKeptSpare(PreloadOp op)
        {
            lock (preloadLock)
            {
                if (spareKeepOp != op)
                {
                    return;
                }
                spareKeepState = SpareKeepRules.Dropped;
                if (spareChatOp != op)
                {
                    spareKeepOp = null;
                    spareKeepState = SpareKeepRules.None;
                    return;
                }
            }
            dropSpareChat("sleep");
            lock (preloadLock)
            {
                if (spareKeepOp == op)
                {
                    spareKeepOp = null;
                    spareKeepState = SpareKeepRules.None;
                }
            }
        }

        private static long spareKeepTickElapsedMs()
        {
            return Environment.TickCount64 - spareKeepAtTick;
        }

        private static long spareKeepWallElapsedMs()
        {
            return (long)(DateTime.UtcNow - spareKeepAtUtc).TotalMilliseconds;
        }

        /** The app lock is up, staging or being presented (App.isAppLockActive — HomePage.appLockUp's read). */
        private static bool appLockUpForSpareKeep()
        {
            return Application.Current is App app && app.isAppLockActive;
        }
#else
        /** The keep is Android only: no spare is ever kept elsewhere. */
        private static bool dropSpareIfKeptUnproven()
        {
            return false;
        }
#endif

        /** Take the spare for a conversation and present it. Main thread only. Returns null when the spare was attached
         *  (or will attach at its onload) and its present is armed; else a fixed-word refusal (SPARE_WHY_*), and the
         *  caller opens a new page with pushPageLoaded. A refusal that HAD a spare drops it: never two chat WebViews for
         *  one tap. The tests, all under preloadLock, in this order: a spare exists · it is ready or warming · no lock ·
         *  nothing else stages (but the Account's background park, which yields to a user navigation and is cancelled) ·
         *  no chat-info ride · overlay mode holds · no OPEN overlay stage is after the spare's stage (it paints above). */
        public string? pushSpareChat(Action<SingleChatPage> attach, int column, string navKey, int timeoutMs = 4000)
        {
            if (dropSpareIfKeptUnproven())   // a kept spare that is not PROVEN is "no spare" (dropped, the cold path)
            {
                return SPARE_WHY_NONE;
            }
            PreloadOp? op;
            PreloadOp? yieldingWarm = null;
            string? why = null;
            lock (preloadLock)
            {
                op = spareChatOp;
                if (op == null)
                {
                    return SPARE_WHY_NONE;
                }
                // A WARMING spare is taken too (the same tests, the same take); its attach waits for its own ixian:onload
                // (attachSpareOnBoot). SPARE_CLAIM_WARMING = false refuses it instead.
                bool spareBooted = op.target is SingleChatPage rscp && rscp.spareShellBooted;
                if (!OpenPerfRules.spareMayAttach(op.target is SingleChatPage, spareBooted, SPARE_CLAIM_WARMING))
                {
                    why = SPARE_WHY_WARMING;
                }
                else if (lockCoverWaits() || modalOverlayOp != null)
                {
                    why = SPARE_WHY_LOCK;
                }
                else if (preloadPending || (activePreload != null && !activePreload.parkOnLoad))
                {
                    why = SPARE_WHY_STAGING;
                }
                else if (rideAlong != null)
                {
                    why = SPARE_WHY_ORDER;   // a chat-info ride needs the new stage added LAST (the cold path)
                }
                else if (overlayHost != this || op.host != this
                    || (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() != this)
                {
                    why = SPARE_WHY_HOST;
                }
                else
                {
                    // Z-order: no OPEN overlay stage may sit after the spare's stage.
                    int mine = op.hostGrid.Children.IndexOf(op.stage);
                    if (mine < 0)
                    {
                        why = SPARE_WHY_ORDER;
                    }
                    else
                    {
                        foreach (PreloadOp open in overlayStack)
                        {
                            if (open.hostGrid == op.hostGrid && op.hostGrid.Children.IndexOf(open.stage) > mine)
                            {
                                why = SPARE_WHY_ORDER;
                                break;
                            }
                        }
                    }
                }
                if (why == null)
                {
                    spareChatOp = null;
                    if (activePreload != null && activePreload.parkOnLoad)
                    {
                        // The Account warm-park yields to the tap (pushPageLoaded's rule, mirrored).
                        yieldingWarm = activePreload;
                        warmPending = false;
                        warmClaimRequested = false;
                    }
                    if (op.column != column)
                    {
                        placeStage(op.stage, op.hostGrid, column);   // the window mode changed since the warm
                    }
                    op.column = column;
                    op.navKey = navKey;
                    activePreload = op;   // from here: getStagingPage routes live pushes to it; a user tap elsewhere supersedes it
                    navSeq++;             // a newer navigation than any pending cold re-run
                }
            }
            if (why != null)
            {
                dropSpareChat(why);
                return why;
            }
            if (yieldingWarm != null)
            {
                cancelPreload(yieldingWarm);
            }
            op.p1MarkSpare();   // [P1] diagnostic, temporary: the clock of a spare open starts at the tap, not at the warm; the op is marked as a SPARE open
            if (!(op.target is SingleChatPage scp) || !scp.spareShellBooted)
            {
                // Taken while WARMING: attach must not run onLoad into a document that has not started, so it runs at the
                // spare's own ixian:onload; the present is armed from there as for a ready spare.
                attachSpareOnBoot(op, attach, timeoutMs);
                return null;
            }
            try
            {
                attach((SingleChatPage)op.target);
            }
            catch (Exception ex)
            {
                Logging.error("pushSpareChat: attach failed: " + ex.GetType().Name);
                lock (preloadLock)
                {
                    if (activePreload == op)
                    {
                        activePreload = null;   // synchronously — the caller's fallback must not dedupe against this op
                    }
                }
                cancelPreload(op);   // disposes the page (its own clear is then a no-op)
                return SPARE_WHY_ATTACH;
            }
            // Failsafe: never leave the user waiting on a shell that won't signal.
            Task.Delay(timeoutMs).ContinueWith(_ =>
            {
                presentPreload(op, "timeout");
            });
            return null;
        }

        /* ————— A tap takes the WARMING spare ————————————————————————————————————————————
         * pushSpareChat took the op: spareChatOp is clear (a second tap reads `none`) and activePreload = op (a tap on
         * another row supersedes it). The document has NOT started, so the attach is parked on the page and runs ONE
         * time, on the main thread, from the spare's own ixian:onload (webViewNavigating, after the page's onNavigating
         * marked it started). NOTHING presents before the attach: a document with no friend is never shown. A spare that
         * does not start in SPARE_CLAIM_BOOT_MS is cancelled; the host runs the tap again cold (onSpareClaimAbandoned). */
        private const bool SPARE_CLAIM_WARMING = true;      // false = a warming spare is refused (why=warming)
        private const int SPARE_CLAIM_BOOT_MS = 1000;       // about four times the time that a spare still needs to start
        private Action? spareAttachOnBoot = null;           // set on the TAKEN spare's page only; consumed by Interlocked.Exchange

        private void attachSpareOnBoot(PreloadOp op, Action<SingleChatPage> attach, int timeoutMs)
        {
            SingleChatPage spare = (SingleChatPage)op.target;   // pushSpareChat's spareMayAttach required a SingleChatPage
            long t0 = P1Perf.now();
            Action run = () =>
            {
                bool mine;
                lock (preloadLock) { mine = activePreload == op && !op.abandoned; }
                if (!mine)
                {
                    return;   // superseded, swept or cancelled meanwhile — cancelPreload owns the teardown
                }
                P1Perf.line(OpenPerfRules.p1ClaimWait(P1Perf.msSince(t0)));   // [P1] diagnostic, temporary: how long this claim waited (fixed words and an integer)
                try
                {
                    attach(spare);
                }
                catch (Exception ex)
                {
                    Logging.error("attachSpareOnBoot: attach failed: " + ex.GetType().Name);
                    abandonSpareClaim(op, SPARE_WHY_ATTACH);
                    return;
                }
                Task.Delay(timeoutMs).ContinueWith(_ =>
                {
                    presentPreload(op, "timeout");
                });
            };
            SpixiContentPage page = op.target;
            Interlocked.Exchange(ref page.spareAttachOnBoot, run);
            if (spare.spareShellBooted)
            {
                Interlocked.Exchange(ref page.spareAttachOnBoot, null)?.Invoke();   // cannot happen while Navigating runs on the main thread (pushSpareChat read false in this same turn); it keeps a Navigating from another thread from parking an attach that nobody runs
                return;
            }
            Task.Delay(SPARE_CLAIM_BOOT_MS).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
            {
                if (Interlocked.Exchange(ref page.spareAttachOnBoot, null) != null)
                {
                    abandonSpareClaim(op, "boot");   // never booted: no attach ran, nothing was shown
                }
            }));
        }

        /** Drop a spare that was taken while warming and could not attach, and give the tap back to the host.
         *  activePreload is cleared synchronously, as in the catch of pushSpareChat: the cold push must not meet a dead op
         *  with the same navKey. `why` is a fixed word. Main thread. */
        private void abandonSpareClaim(PreloadOp op, string why)
        {
            bool mine;
            lock (preloadLock)
            {
                mine = activePreload == op;
                if (mine)
                {
                    activePreload = null;
                }
            }
            cancelPreload(op);
            if (!mine || op.navKey == null)
            {
                return;   // the user went elsewhere: nothing to give back
            }
            P1Perf.line(OpenPerfRules.p1ClaimAbandon(why));   // [P1] diagnostic, temporary (a fixed word)
            if (!OpenPerfRules.takenClaimRetries(why))
            {
                return;
            }
            try
            {
                onSpareClaimAbandoned(op.navKey);
            }
            catch (Exception ex)
            {
                Logging.warn("onSpareClaimAbandoned: " + ex.GetType().Name);
            }
        }

        /** The host's chat sweep (HomePage.closeChatOverlays) drops a STAGING chat only when it has a friend; a spare that
         *  was taken while warming has none until its onload. This drops that one: abandoned first (an attach that comes
         *  later then returns) AND activePreload cleared SYNCHRONOUSLY under the same lock (cancelPreload clears it on the
         *  main thread, which can be later; a tap before that must not meet this dead op), the parked attach cleared, the
         *  op cancelled. When `why` is a leave, navSeq counts up first, with any op or with none; for any other op nothing
         *  more is done. dropSpareChat runs it too. takenClaimRetries(why) decides whether the tap runs again cold. Any thread. */
        public static void cancelTakenWarmingSpare(string why)
        {
            PreloadOp? op;
            long seq;
            lock (preloadLock)
            {
                if (!OpenPerfRules.takenClaimRetries(why))
                {
                    navSeq++;   // a LEAVE (close · host · stop · sleep) is newer than any pending cold re-run too, even with no op here
                }
                op = activePreload;
                if (op == null || !(op.target is SingleChatPage s) || s.friend != null)
                {
                    return;
                }
                op.abandoned = true;
                activePreload = null;   // synchronously — the cold re-run (or the user's next tap) must not meet this op
                seq = navSeq;
            }
            Interlocked.Exchange(ref op.target.spareAttachOnBoot, null);
            cancelPreload(op);
            P1Perf.line(OpenPerfRules.p1ClaimAbandon(why));   // [P1] diagnostic, temporary (a fixed word)
            string? navKey = op.navKey;
            SpixiContentPage host = op.host;
            if (navKey == null || !OpenPerfRules.takenClaimRetries(why))
            {
                return;
            }
            MainThread.BeginInvokeOnMainThread(() =>
            {
                bool stands;
                lock (preloadLock)
                {
                    stands = OpenPerfRules.coldRerunStands(seq, navSeq);
                }
                if (!stands)
                {
                    return;   // the user tapped (or something navigated) after the cancel: the newer one wins
                }
                try
                {
                    host.onSpareClaimAbandoned(navKey);
                }
                catch (Exception ex)
                {
                    Logging.warn("onSpareClaimAbandoned: " + ex.GetType().Name);
                }
            });
        }

        /** The host runs a tap again whose warming spare was abandoned (HomePage: the cold chat open). `navKey` is the key
         *  that C# composed for pushSpareChat, never shell input. Default: nothing. */
        protected virtual void onSpareClaimAbandoned(string navKey)
        {
        }

        /** Called instead of OnAppearing when a modal-mode page is shown in place. Default: nothing; LockPage starts its
         *  authentication from it. */
        public virtual void onPresentedInPlace()
        {
        }

        /** The LIVE lock page, or null. Read-only, never constructs. The lock is the visible surface while it is up, and
         *  it is dark in both themes, so a painter of "the surface of now" (the system bars) must find it. A lock that is
         *  shown in place is in no navigation collection: hence the modalOverlayOp lookup, which comes FIRST. That order
         *  is right for the system bars and wrong for "which lock does the user see" when two locks can stack:
         *  App.sweepStrandedCover looks at the top of the ModalStack itself and falls back to this. */
        public static SpixiContentPage? liveLockPage()
        {
            try
            {
                lock (preloadLock)
                {
                    if (modalOverlayOp != null && modalOverlayOp.target is LockPage inPlace)
                    {
                        return inPlace;
                    }
                }
                INavigation? nav = Application.Current?.MainPage?.Navigation;
                if (nav == null)
                {
                    return null;
                }
                foreach (Page p in nav.ModalStack)
                {
                    if (p is LockPage modal)
                    {
                        return modal;
                    }
                }
                if (nav.NavigationStack.LastOrDefault() is LockPage top)
                {
                    return top;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("liveLockPage: " + ex);
            }
            return null;
        }

        /** True while a lock is shown in place — hosts must swallow back-button
         *  presses (the lock page is not the CurrentPage, so its own
         *  OnBackButtonPressed guard never runs). */
        public static bool hasModalOverlay()
        {
            lock (preloadLock)
            {
                return modalOverlayOp != null;
            }
        }

        /** True while a LOCK is STAGING through pushModalLoaded: loaded unseen, not presented yet. hasModalOverlay(), the
         *  ModalStack and the NavigationStack do not see it in that window, and no call surface must be presented under a
         *  lock that is on its way (CallPage.lockUp reads this). Derived state: presentPreload and cancelPreload always
         *  clear activePreload, so this cannot stay true. */
        public static bool isLockStaging()
        {
            lock (preloadLock)
            {
                PreloadOp? op = activePreload;
                if (op != null && op.modalMode && op.target is LockPage)
                {
                    return true;
                }
                // The RESERVED time, before the stage exists (see lockPreloadPending). A negative age must not read as "just
                // now".
                if (lockPreloadPending)
                {
                    double age = (Environment.TickCount64 - lockPreloadPendingAt) / 1000.0;   // monotonic
                    return age >= 0 && age <= LOCK_PRELOAD_PENDING_MAX_SECONDS;
                }
                return false;
            }
        }

        /** Close an in-place-presented modal (the lock, after auth). Returns false if
         *  this page was not presented that way — caller falls back to PopModalAsync. */
        public static bool closeModalOverlay(SpixiContentPage page)
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                op = modalOverlayOp;
                if (op == null || op.target != page)
                {
                    return false;
                }
                modalOverlayOp = null;
            }
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    // Hide first (a property change, no repaint), let the frame commit, then detach and dispose the WebView.
                    op.stage.Opacity = 0;
                    op.stage.InputTransparent = true;
                    syncKeyCover();   // before the lock's view leaves the tree: the page that had the focus has it again
                    await Task.Delay(100);
                    op.hostGrid.Children.Remove(op.stage);
                    op.stage.Content = null;
                    op.target.Content = op.targetContent;
                    op.target.Dispose();
                }
                catch (Exception ex)
                {
                    Logging.error("Modal overlay close failed: " + ex);
                    syncKeyCover();   // a failed close never leaves the pages without keys
                }
                // Give the system-bar strip back to the page that is visible again. A lock that was shown in place closes
                // through THIS method, not through closeOverlay, so the repaint must be here too.
                repaintSystemBars(visibleSurfacePage(op.host));
            });
            // A call surface is never presented while a lock is up: assert the VoIP state again now that the lock goes
            // (the ring or the bar comes back at the next UI tick; no live call = nothing).
            UIHelpers.refreshAppRequests = true;
            return true;
        }

        public static void setOverlayHost(SpixiContentPage host)
        {
            List<PreloadOp> stale;
            PreloadOp? staleModal;
            lock (preloadLock)
            {
                stale = new List<PreloadOp>(overlayStack);
                overlayStack.Clear();
                overlayHost = host;
                // A lock that is shown in place on the OLD host would stay unseen, with back swallowed: drop and dispose it,
                // and clear the app's lock latch (onLockPresentFailed), so that the NEXT resume locks again (fail closed).
                // Almost unreachable: a new host needs an action of the user, and the visible lock blocks that.
                staleModal = modalOverlayOp;
                modalOverlayOp = null;
            }
            if (staleModal != null)
            {
                syncKeyCover();
                try { staleModal.target.Dispose(); } catch { }
                if (staleModal.target is LockPage)
                {
                    (Application.Current as App)?.onLockPresentFailed();
                }
            }
            // The native call stage is a child of the OLD host's grid: a new host would leave it unseen, with no ring and
            // no bar for this call or for a later one. Tear it down and assert again: a live call is staged on the new
            // host at the next tick.
            try
            {
                CallPage.hideSurface();
                UIHelpers.refreshAppRequests = true;
            }
            catch (Exception ex)
            {
                Logging.warn("setOverlayHost (call surface): " + ex);
            }
            // A new host (the HomePage singleton was reset) orphans the overlays of before: tear their WebViews down.
            foreach (PreloadOp op in stale)
            {
                try { op.target.leftCovered = true; op.target.Dispose(); } catch { }
            }
            // A parked overlay is a child of the OLD host's grid too.
            disposeParkedOverlay();
            // So is the spare chat page.
            dropSpareChat("host");
        }

        public static SpixiContentPage? getTopOverlay()
        {
            lock (preloadLock)
            {
                return overlayStack.Count > 0 ? overlayStack[overlayStack.Count - 1].target : null;
            }
        }

        /** The registered overlay host (HomePage): the grid that the native call surface is staged into. Null until
         *  HomePage registers. */
        public static SpixiContentPage? getOverlayHost()
        {
            lock (preloadLock)
            {
                return overlayHost;
            }
        }

        // For Utils.getChatPage / reloadAllPages: overlay pages are live surfaces but
        // are not in the NavigationStack.
        public static List<SpixiContentPage> getOverlayPages()
        {
            lock (preloadLock)
            {
                List<SpixiContentPage> pages = new List<SpixiContentPage>();
                foreach (PreloadOp op in overlayStack)
                {
                    pages.Add(op.target);
                }
                return pages;
            }
        }

        /** The stage INSET of the open overlay that shows `page`; Thickness.Zero when that page is not an open overlay.
         *  A page that is opened FROM an overlay page passes this as its own stageMargin (with column = -1), so that it
         *  covers its OPENER EXACTLY. A pin to column 1 would cover only the detail region of a full-span pane: the hub
         *  beside it would stay visible and live, and its rows would open pages behind the new one. */
        public static Thickness getOverlayStageMargin(SpixiContentPage page)
        {
            lock (preloadLock)
            {
                PreloadOp? op = overlayStack.Find(o => o.target == page);
                return op != null ? op.stageMargin : default;
            }
        }

        /* SECURITY GATE. Call state never goes to an UNTRUSTED WebView, and an untrusted WebView never acts on a call.
         * Outbound: call state is pushed to ONE WebView only, CallPage's own (CallPage.pushState). Inbound: onAppAccept
         * and onAppReject (for a call session) and the hang up of onNavigatingGlobal refuse a page that answers false
         * here. MiniAppPage (third-party code, and it IS on the NavigationStack) overrides this to false: keep it so, and
         * never remove the gate. */
        public virtual bool acceptsCallPushes => true;

        /* The three broadcast methods below keep their names for their callers (VoIPManager, HomePage), but they present
         * or dismiss the ONE native call surface (CallPage). No shell gets a call push. */

        /** Assert the CURRENT VoIP state onto the native call surface —
         *  ring (incoming, unanswered) / bar (dialing, in-call) / dismissed.
         *  Idempotent; safe from any thread (CallPage marshals). */
        public static void broadcastCallState()
        {
            try
            {
                // Read the VoIP state ONE time. endVoIPSession clears currentCallContact on another thread, so a second read
                // per branch could throw in the middle of a teardown, and the catch below would leave a STALE surface up. A
                // call that is torn down (or half torn down) = hide.
                byte[]? sid = VoIPManager.currentCallSessionId;
                Friend? contact = VoIPManager.currentCallContact;
                if (!VoIPManager.isInitiated() || sid == null || contact == null)
                {
                    CallPage.hideSurface();
                }
                else if (VoIPManager.currentCallAccepted)
                {
                    if (VoIPManager.currentCallCalleeAccepted)
                    {
                        CallPage.showBar(sid, SpixiLocalization._SL("global-call-in-call") + " - " + contact.nickname, VoIPManager.currentCallStartedTime);
                    }
                    else
                    {
                        CallPage.showBar(sid, SpixiLocalization._SL("global-call-dialing") + " " + contact.nickname + "...", 0);
                    }
                }
                else
                {
                    CallPage.showRing(contact, sid);
                }
            }
            catch (Exception e)
            {
                Logging.warn("broadcastCallState: " + e);
            }
        }

        /** Active-call / dialing bar → the native surface's top strip. */
        public static void broadcastCallBar(byte[] session_id, string text, long call_started_time)
        {
            try { CallPage.showBar(session_id, text, call_started_time); }
            catch (Exception e) { Logging.warn("broadcastCallBar: " + e); }
        }

        /** Call over (any path) → dismiss the native surface. */
        public static void broadcastHideCallBar()
        {
            try { CallPage.hideSurface(); }
            catch (Exception e) { Logging.warn("broadcastHideCallBar: " + e); }
        }

        /* ————— A slide-out in flight swallows back ——————————————————————————————————————
         * closeOverlay removes the op from overlayStack synchronously, at its top, so that back handling and the same-tag
         * sweep see it as closed. During the slide the panel is still VISIBLE, and a second back press would find an EMPTY
         * stack and go on to base.OnBackButtonPressed(), which sends the app to the background. InputTransparent does not
         * help: it rules TOUCH, and the hardware back of Android does not ask the visual tree. A counter does.
         * Read by HomePage.OnBackButtonPressed BEFORE it can reach `base`. */
        private static int slideOutInFlight = 0;
        private static long slideOutStartedAt = 0;
        /* The counter alone is a LATCH: if TranslateTo never completes (the handler is torn down in flight, or the app
         * is suspended in the animation), the `finally` never runs and hardware back would be dead for the session. So
         * the answer also has an age limit, much longer than one animation. */
        private const double SLIDE_OUT_MAX_SECONDS = 1;

        public static bool isOverlaySlidingOut()
        {
            if (System.Threading.Volatile.Read(ref slideOutInFlight) <= 0)
            {
                return false;
            }
            long started = System.Threading.Interlocked.Read(ref slideOutStartedAt);
            if (started <= 0)
            {
                return false;
            }
            double age = (Environment.TickCount64 - started) / 1000.0;
            return age >= 0 && age <= SLIDE_OUT_MAX_SECONDS;
        }

        /* Hardware or host back: close the top overlay if one is open. Returns true when handled. Only the HARDWARE BACK
         * caller passes `slideOut`; the other caller closes the overlays above a buried Account pane, and that must be
         * instant. */
        public static bool closeTopOverlay(bool slideOut = false)
        {
            PreloadOp? top;
            lock (preloadLock)
            {
                top = overlayStack.Count > 0 ? overlayStack[overlayStack.Count - 1] : null;
            }
            if (top == null)
            {
                return false;
            }
            closeOverlay(top, slideOut);
            return true;
        }

        private static void closeOverlay(PreloadOp op, bool slideOut = false)
        {
            long p1T0 = P1Perf.now();   // [P1] diagnostic, temporary
            SpixiContentPage? host;
            PreloadOp? evicted = null;
            bool parked = false;
            lock (preloadLock)
            {
                // Two closers at the same time (closeTopOverlay reads the top outside the lock) must not both run the
                // teardown and the host hook.
                if (!leaveStack(op))
                {
                    return;
                }
                // A back press soon after the OPEN aborts the slide-in, whose `finally` would then set TranslationX = 0 in
                // the middle of the slide-out. The flag stops that.
                op.closing = true;
                host = overlayHost;
                // Only a shell that STARTED is kept warm. A page that was presented by the timeout with a WebView that never
                // loaded (pageLoaded false) takes the dispose path, so that the next tap builds a new one.
                if (op.parkOnClose && op.target.pageLoaded)
                {
                    // PARK: the stage stays in the host grid (hidden below); the page and its WebView stay alive. The slot
                    // is claimed in the SAME lock section that removes the op from the stack: an ixian:settings that lands
                    // in the hide window finds the parked op and shows it again, and no second SettingsPage is made. One
                    // slot: another parked op is evicted, and disposed on the main thread below.
                    if (parkedOverlay != null && parkedOverlay != op)
                    {
                        evicted = parkedOverlay;
                    }
                    parkedOverlay = op;
                    parked = true;
                }
            }
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                string p1Kind = p1CloseStart(op, parked, slideOut);   // [P1] diagnostic, temporary
                dropHoldShield(op);   // a close during the hold takes the shield with it
                if (evicted != null)
                {
                    try
                    {
                        evicted.hostGrid.Children.Remove(evicted.stage);
                        evicted.stage.Content = null;
                        evicted.target.Content = evicted.targetContent;
                        evicted.target.Dispose();
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("park eviction: " + ex);
                    }
                }
                try
                {
                    // Branch on the CLAIM (parked), not on the flag: a parkOnClose op that failed the pageLoaded test must
                    // take the dispose path below.
                    if (parked)
                    {
                        // Hide ONLY while still parked: a re-present that already took the op back must not have its page
                        // hidden.
                        bool stillParked;
                        lock (preloadLock)
                        {
                            stillParked = parkedOverlay == op;
                        }
                        if (stillParked)
                        {
                            op.stage.Opacity = 0;
                            op.stage.InputTransparent = true;
                            // A parked op REUSES its stage at the next present, so the translation is reset here too. The
                            // `finally` of the slide-in skips a CLOSING stage; the exit paths give the reset (this one and
                            // the dispose branch below).
                            op.stage.TranslationX = 0;
                        }
                        if (stillParked)
                        {
                            p1CloseDone(p1Kind, p1T0);   // [P1] diagnostic, temporary: the parked stage is hidden
                        }
                    }
                    else
                    {
                        /* The slide-out. Rule 1: an op that SLID IN slides out, on every platform and in every column (the
                         * mirror of slideStageIn, which has no column test and no platform test). Rule 2, iOS only: every
                         * other back-initiated close slides right, as a native pop does, but never a stage that is pinned to
                         * a column (it would move over the pane beside it). Every other close (the close-audits, a tab
                         * switch, removePage) passes slideOut = false and is instant. */
                        bool isIos = Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS;
                        bool mirrorSlide = op.slideIn;
                        bool legacyIosSlide = isIos && !op.slideIn && op.column < 0;
                        if (slideOut && (mirrorSlide || legacyIosSlide))
                        {
                            System.Threading.Interlocked.Exchange(ref slideOutStartedAt, Environment.TickCount64);
                            System.Threading.Interlocked.Increment(ref slideOutInFlight);
                            try
                            {
                                // The stage loses input BEFORE the first frame: the op left overlayStack at the top of this
                                // method, so a second back press in the slide must not go on to the native stack, and no
                                // button of the closing page must act. A stage with fixed input (inputFixed) is never changed.
                                if (!op.inputFixed) op.stage.InputTransparent = true;
                                double w = op.stage.Width > 0
                                    ? op.stage.Width
                                    : (op.host.Width > 0 ? op.host.Width : 500);
                                // Two timings, on purpose. An op that slid in gets the mirror of slideStageIn (CubicIn: the
                                // mirror of an entry that slows down is an exit that speeds up). Every other close on iOS
                                // keeps 250 ms and CubicOut.
                                /* The host that animated the column of this overlay in animates it out (ScreenSlideOutMs, CubicIn).
                                 * Width: the stage keeps its width (pinned at the column's leading edge) and fades while the host
                                 * closes the column. Push: the host closes the column at once, and the opaque stage (pinned to the
                                 * window's trailing edge) travels its full width out. Any failure = the mirror below. */
                                ColumnMotion exitMotion = ColumnMotion.None;
                                if (op.slideIn)
                                {
                                    try { exitMotion = op.host.overlayColumnMotion(op.target, false, out _); }
                                    catch (Exception) { exitMotion = ColumnMotion.None; }
                                }
                                if (exitMotion != ColumnMotion.None)
                                {
                                    pinStageWidth(op, w, exitMotion == ColumnMotion.Push);
                                    try { op.host.startOverlayColumnExit(op.target, exitMotion); }
                                    catch (Exception ex) { Logging.warn("startOverlayColumnExit: " + ex.GetType().Name); }
                                    if (exitMotion == ColumnMotion.Push)
                                    {
                                        await op.stage.TranslateTo(w, 0, ScreenSlideOutMs, Easing.CubicIn);
                                    }
                                    else
                                    {
                                        await op.stage.FadeTo(0, ScreenSlideOutMs, Easing.CubicIn);
                                    }
                                }
                                else if (op.slideIn)
                                {
                                    // The mirror: a part of the width as travel (SlideTravel) and a fade to 0, CubicIn.
                                    await Task.WhenAll(
                                        op.stage.TranslateTo(w * SlideTravel, 0, ScreenSlideOutMs, Easing.CubicIn),
                                        op.stage.FadeTo(0, ScreenSlideOutMs, Easing.CubicIn));
                                }
                                else
                                {
                                    await op.stage.TranslateTo(w, 0, 250, Easing.CubicOut);
                                }
                            }
                            catch { }
                            finally
                            {
                                System.Threading.Interlocked.Decrement(ref slideOutInFlight);
                            }
                        }
                        // HIDE first (a change of Opacity makes no repaint), let the frame commit, and only THEN detach and
                        // dispose: on WinUI, a WebView2 surface that is torn down in the frame in which it is still visible
                        // shows for a moment.
                        op.stage.Opacity = 0;
                        // a stage with fixed input (inputFixed) is never changed
                        if (!op.inputFixed) op.stage.InputTransparent = true;
                        // The wait before the teardown: one frame on Android, 100 ms on the other platforms
                        // (OpenPerfRules.closeHideWaitMs).
                        await Task.Delay(OpenPerfRules.closeHideWaitMs(
                            Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.WinUI,
                            Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android));
                        p1CloseStep(p1Kind, "posted", p1T0);   // [P1] close probe, temporary: the posted hide wait is over
                        op.hostGrid.Children.Remove(op.stage);
                        p1CloseStep(p1Kind, "removed", p1T0);   // [P1] close probe, temporary: just after the Remove
                        p1CloseDone(p1Kind, p1T0);   // [P1] diagnostic, temporary: the stage is removed
                        op.stage.TranslationX = 0;   // never give a translated stage to a reuse path
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;   // reattach for a clean Dispose
                        op.target.Dispose();                    // tear the WebView down
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Overlay close failed: " + ex);
                }
                // The overlay had the system-bar strip: give it back to the page that is visible again, BEFORE the host's
                // own close hook runs (that hook can navigate, and a navigation paints the bars itself).
                repaintSystemBars(visibleSurfacePage(host));
                PreloadOp? hookRider = op.riderHook;   // the chat info of a held swap stays through this chat's "close its info panes" hook
                if (hookRider != null)
                {
                    hookRider.keepThroughHook = true;
                }
                try
                {
                    host?.onOverlayClosed(op.target);
                }
                catch (Exception ex)
                {
                    Logging.error("onOverlayClosed failed: " + ex);
                }
                if (hookRider != null)
                {
                    hookRider.keepThroughHook = false;
                }
            });
        }

        /* [P1] diagnostic, temporary: "close <kind> start slide=", on the main-thread turn of the close (only a claimed
         * close comes here). slide = the slide-out branch will run (the same test; a parked close never slides). */
        private static string p1CloseStart(PreloadOp op, bool parked, bool slideOut)
        {
            string kind = P1Perf.kind(op.target);
            if (P1Perf.enabled)
            {
                bool ios = Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS;
                bool slide = !parked && slideOut && (op.slideIn || (ios && op.column < 0));
                P1Perf.line("close " + kind + " start slide=" + (slide ? "1" : "0"));
            }
            return kind;
        }

        /* [P1] close probe, temporary: "close <kind> posted|removed ms=" from the SAME t0 as `done` (the closeOverlay
         * call). Fixed words and an integer: `step` is a literal at each call. */
        private static void p1CloseStep(string kind, string step, long t0)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            P1Perf.line("close " + kind + " " + step + " ms=" + P1Perf.msSince(t0));
        }

        /* [P1] diagnostic, temporary: "close <kind> done ms=" and the frame window. */
        private static void p1CloseDone(string kind, long t0)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            P1Perf.line("close " + kind + " done ms=" + P1Perf.msSince(t0));
            P1Perf.framesAfter("close-" + kind);
        }

        /* Which page has the system-bar strip when the thing above it goes away? A lock first (see below). Then the top
         * overlay: one can still be open UNDER a closing lock or a closing overlay, and it, not the host, is what the
         * user sees. The caller's page is the fallback when the stack is empty. */
        private static SpixiContentPage? visibleSurfacePage(SpixiContentPage? fallback)
        {
            try
            {
                // A LOCK IS ABOVE EVERYTHING. A lock that is shown in place is in no collection that the code below reads,
                // and it is dark in both themes: the bars are painted from it, not from the page under it. If no lock is
                // up, nothing below changes.
                SpixiContentPage? lockPage = liveLockPage();
                if (lockPage != null)
                {
                    return lockPage;
                }
                lock (preloadLock)
                {
                    if (overlayStack.Count > 0)
                    {
                        return overlayStack[overlayStack.Count - 1].target;
                    }
                }
                // With no overlay open and no caller page, the surface that becomes visible is the CURRENT page of the root
                // navigation (a lock that was pushed as a modal page over a plain pushed page). To pop a modal page is not
                // a navigation, so nothing else paints the bars then.
                if (fallback == null)
                {
                    return (Application.Current?.MainPage as NavigationPage)?.CurrentPage as SpixiContentPage;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("visibleSurfacePage: " + ex);
            }
            return fallback;
        }

        /** Paint the bars for THIS page's own surface of now. The home shell calls it at every change of tab: the
         *  surface under the status bar changes with the tab and nothing navigates. */
        protected void repaintOwnSystemBars()
        {
            repaintSystemBars(this);
        }

        /** For a caller outside this class, where a page becomes visible with no navigation (an unlock, a theme change):
         *  paint the bars for the surface that is visible now (a lock, else the top overlay, else `page`). */
        public static void repaintSystemBarsFor(SpixiContentPage? page)
        {
            repaintSystemBars(visibleSurfacePage(page));
        }

        /* Paint the Android system-bar strip for a page that is visible with no navigation behind it: an overlay or a
         * lock that was shown in place went away, the host was never detached, and nothing else paints. Nothing on the
         * other platforms. */
        private static void repaintSystemBars(SpixiContentPage? page)
        {
#if ANDROID
            try
            {
                if (page != null)
                {
                    string bottom = page.liveSurfaceColorString();
                    string top = page.systemBarSurfaceColorString();
                    // A diagnostic: every repaint that happens, with the page that asked and the two colours.
                    SPIXI.Meta.SLockDiag.barsRepainted(page.GetType().Name, bottom, top);
                    SPlatformUtils.setEdgeToEdge(bottom, top);   // bottom, top: both resolved now
                }
                else
                {
                    // Resolved to no page: nothing is painted, and the bars keep what the screen before asked for.
                    SPIXI.Meta.SLockDiag.barsNotRepainted("repaintSystemBars: visibleSurfacePage resolved null");
                }
            }
            catch (Exception ex)
            {
                Logging.warn("repaintSystemBars: " + ex);
            }
#endif
        }

        /* Back for an overlay page. An overlay page is not on the navigation stack, so Android gives the back press to
         * the host (HomePage), and the host asks the top overlay here first: an overlay that has a dialog of its shell
         * open handles the press itself and returns true. */
        public virtual bool routeShellBack() { return false; }

        /* ————— The cover handshake (Account → another tab) ——————————————————————————————
         * The Account pane closes ON the painted cover of the home shell, not at its exit; else the page under it
         * shows for a moment.
         *   settings.html ── ixian:landtab:<id> ─▶ SettingsPage: its exit work, then popOnCoverPainted() (not popPageAsync())
         *   this class    ── onCoverHandoff() ───▶ HomePage pushes onHandoff to home.html
         *   home.html     ── ixian:coverpainted ─▶ HomePage → coverPainted() → the waiter pops
         * Upper limit: CoverWaitBackstopMs. ONE waiter slot. A cover that was painted just before the waiter registered
         * counts while it is not older than CoverPaintedFreshMs. The two log lines have fixed words only. */
        private static SpixiContentPage? coverWaiter = null;
        private static int coverWaitSeq = 0;
        private static long coverPaintedTick = 0;
        private const int CoverWaitBackstopMs = 400;
        private const int CoverPaintedFreshMs = 600;
#if WINDOWS
        private const int CoverSettleWindowsMs = 120;   // the time that WebView2 needs to composite after `coverpainted`
#endif

        /// <summary>The overlay host's hook: push the hand-off consumer to the home shell.</summary>
        protected internal virtual void onCoverHandoff() { }

        /// <summary>A PARKED page is shown again (no onLoad): a page that shows state which another page can
        /// change pushes it again here.</summary>
        protected internal virtual void onRepresentedNative() { }

        /// <summary>
        /// Pop this overlay when the home shell reports its cover painted (or at the backstop).
        /// The caller has already run its own exit cleanup; this only defers the pop.
        /// </summary>
        protected void popOnCoverPainted()
        {
            bool paintedAlready;
            int seq;
            SpixiContentPage? host;
            lock (preloadLock)
            {
                paintedAlready = coverPaintedTick != 0 && Environment.TickCount64 - coverPaintedTick <= CoverPaintedFreshMs;
                coverPaintedTick = 0;
                seq = ++coverWaitSeq;
                coverWaiter = paintedAlready ? null : this;
                host = overlayHost;
            }
            if (paintedAlready)
            {
#if WINDOWS
                // A cover that was painted a moment ago has the same WebView2 exposure: the same settle.
                IXICore.Meta.Logging.info("[L14] cover already painted — pop after settle " + CoverSettleWindowsMs + " ms");
                _ = Task.Delay(CoverSettleWindowsMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
                {
                    try { popPageAsync(); }
                    catch (Exception ex) { Logging.warn("handoff pop failed: " + ex); }
                }));
#else
                IXICore.Meta.Logging.info("[L14] cover already painted — pop now");
                popPageAsync();
#endif
                return;
            }
            try { host?.onCoverHandoff(); }
            catch (Exception ex) { Logging.warn("onCoverHandoff failed: " + ex); }
            _ = Task.Run(async () =>
            {
                await Task.Delay(CoverWaitBackstopMs);
                releaseCoverWaiter(seq, "backstop");
            });
        }

        /// <summary>The home shell's `ixian:coverpainted` — release the waiter, if any.</summary>
        public static void coverPainted()
        {
            P1Perf.line("landtab cover");   // [P1] diagnostic, temporary (HomePage's ixian:coverpainted)
            int seq;
            lock (preloadLock)
            {
                coverPaintedTick = Environment.TickCount64;
                seq = coverWaitSeq;
            }
            releaseCoverWaiter(seq, "cover");
        }

        private static void releaseCoverWaiter(int seq, string why)
        {
            SpixiContentPage? waiter;
            lock (preloadLock)
            {
                if (coverWaiter == null || seq != coverWaitSeq)
                {
                    return;                       // nothing waiting, or a newer wait owns the slot
                }
                waiter = coverWaiter;
                coverWaiter = null;
            }
            int settleMs = 0;
#if WINDOWS
            // Windows: the shell says that the cover is committed, but WebView2 composites a WebView that is UNDER
            // another native view on its own schedule. A short settle, only on the "cover" signal (the upper limit
            // has already waited). Logged with its value.
            if (why == "cover")
            {
                settleMs = CoverSettleWindowsMs;
            }
#endif
            IXICore.Meta.Logging.info("[L14] handoff pop released by " + why + (settleMs > 0 ? " (+settle " + settleMs + " ms)" : ""));
            Action pop = () => MainThread.BeginInvokeOnMainThread(() =>
            {
                try { waiter.popPageAsync(); }
                catch (Exception ex) { Logging.warn("handoff pop failed: " + ex); }
            });
            if (settleMs > 0)
            {
                _ = Task.Delay(settleMs).ContinueWith(_ => pop());
            }
            else
            {
                pop();
            }
        }

        // Called on the overlay HOST (HomePage) after an overlay closed. The host was never detached, so OnAppearing
        // does not come; what the host must refresh after a close is done here.
        public virtual void onOverlayClosed(SpixiContentPage overlay)
        {
        }

        // Called on the overlay HOST in the same main-thread frame in which an overlay-mode page is made VISIBLE.
        // Presentation only: HomePage pins the chat-info pane to its column and opens the column here, so that the
        // pane shows fully painted in one frame.
        public virtual void onOverlayPresented(SpixiContentPage overlay)
        {
        }

        /* A host that owns the column of an overlay can own its motion (the desktop chat-info pane is in a column of
         * HomePage). The host animates its column on the slide clock and the STAGE does its half:
         *   Width: the stage is laid out at the pane width, anchored at the column's leading edge (the window clips it
         *          while the column grows); no travel, it fades on the same clock.
         *   Push:  the stage is laid out at the pane width with its trailing edge on the window edge, opaque, and
         *          travels the full pane width; the host widens the column ONE time at the end.
         * None (the default): the part slide and the fade. Presentation only: nothing is attached again, no WebView is
         * shared. A pure query: revealStage (entering) and the slide branch of closeOverlay (leaving) ask it. */
        public enum ColumnMotion { None, Width, Push }

        public virtual ColumnMotion overlayColumnMotion(SpixiContentPage overlay, bool entering, out double paneWidth)
        {
            paneWidth = 0;
            return ColumnMotion.None;
        }

        /* The host side of the LEAVING half: closeOverlay calls it just after the stage was pinned to its width and
         * before the stage animation starts (the column closes on the same clock). */
        public virtual void startOverlayColumnExit(SpixiContentPage overlay, ColumnMotion motion)
        {
        }

        /* The slide clock, for a host that animates its column beside the stage. */
        public static uint slideInMs => ScreenSlideInMs;
        public static uint slideOutMs => ScreenSlideOutMs;
        public static Easing slideInEasing => ScreenSlideEasing;

        /* Lay a stage out at a fixed width, anchored at the column's leading (Start) or trailing (End) edge, so that a
         * column narrower than the pane CLIPS it and the shell inside does not reflow. */
        private static void pinStageWidth(PreloadOp op, double width, bool alignEnd)
        {
            op.stage.WidthRequest = width;
            op.stage.HorizontalOptions = alignEnd ? LayoutOptions.End : LayoutOptions.Start;
        }

        /* The column motion is over: the stage fills its column again. Main thread. Nothing for a target that is not
         * an open overlay. */
        public static void releaseStageWidth(SpixiContentPage target)
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                op = overlayStack.Find(o => o.target == target);
            }
            if (op == null)
            {
                return;
            }
            try
            {
                op.stage.WidthRequest = -1;
                op.stage.HorizontalOptions = LayoutOptions.Fill;
            }
            catch (Exception ex)
            {
                Logging.warn("releaseStageWidth: " + ex.GetType().Name);
            }
        }

        // Move a PRESENTED overlay stage. Presentation only (attached properties and the margin): nothing is attached
        // again. column >= 0 pins to that grid column; column < 0 = the full span. It changes op.column: this IS the
        // op's placement from now on (relayoutPinnedOverlays returns it here after a resize). MAIN THREAD ONLY.
        public static void rehomeOverlay(SpixiContentPage target, int column)
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                op = overlayStack.Find(o => o.target == target);
            }
            if (op == null)
            {
                return;
            }
            try
            {
                op.stage.Margin = new Thickness(0);
                // stageMargin is the op's memory of the inset of its stage (a page that is opened from it takes it, to
                // cover its opener exactly). This method writes the real margin, so the memory changes with it.
                op.stageMargin = new Thickness(0);
                if (column >= 0 && op.hostGrid.ColumnDefinitions.Count > column)
                {
                    Grid.SetColumnSpan(op.stage, 1);
                    Grid.SetColumn(op.stage, column);
                }
                else
                {
                    Grid.SetColumn(op.stage, 0);
                    Grid.SetColumnSpan(op.stage, Math.Max(1, op.hostGrid.ColumnDefinitions.Count));
                    column = -1;
                }
                op.column = column;
            }
            catch (Exception ex)
            {
                Logging.warn("rehomeOverlay: " + ex);
            }
        }

        // A resize across the pane breakpoint must not leave a column-pinned overlay open in a column with no width.
        // At each crossing every pinned stage moves: narrow → column 0 with the full span; wide → back to its column.
        // A still-STAGING overlay-mode op is included, so that its present cannot land in a closed column. op.column
        // does NOT change: it is the memory of where to return. Full-span ops (column < 0) are not touched.
        public static void relayoutPinnedOverlays(bool wide)
        {
            pinnedWide = wide; List<PreloadOp> ops;
            lock (preloadLock)
            {
                ops = new List<PreloadOp>(overlayStack);
                if (activePreload != null && activePreload.overlayMode)
                {
                    ops.Add(activePreload);
                }
            }
            foreach (PreloadOp op in ops)
            {
                if (op.column < 0)
                {
                    continue;
                }
                try
                {
                    if (wide && op.hostGrid.ColumnDefinitions.Count > op.column)
                    {
                        Grid.SetColumnSpan(op.stage, 1);
                        Grid.SetColumn(op.stage, op.column);
                    }
                    else
                    {
                        Grid.SetColumn(op.stage, 0);
                        Grid.SetColumnSpan(op.stage, Math.Max(1, op.hostGrid.ColumnDefinitions.Count));
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("relayoutPinnedOverlays: " + ex);
                }
            }
        }

        /* relayoutPinnedOverlays leaves full-span ops alone, but the Account pane is a full-span op with a STAGE MARGIN
         * (the strip of the rail), and that margin is correct only while the home shell draws the rail. Narrow → the
         * margin is 0 (the stage covers the window) and the op's memory (op.stageMargin) is kept; wide → the margin
         * comes back. Presentation only. Returns the pages that it changed, so that the host can tell each one its
         * layout (SettingsPage.applyWindowWide). MAIN THREAD ONLY. */
        public static List<SpixiContentPage> relayoutInsetOverlays(bool wide)
        {
            List<PreloadOp> ops;
            lock (preloadLock)
            {
                ops = new List<PreloadOp>(overlayStack);
                if (activePreload != null && activePreload.overlayMode)
                {
                    ops.Add(activePreload);
                }
            }
            List<SpixiContentPage> touched = new List<SpixiContentPage>();
            foreach (PreloadOp op in ops)
            {
                if (op.column >= 0 || op.stageMargin == default(Thickness))
                {
                    continue;
                }
                try
                {
                    op.stage.Margin = wide ? op.stageMargin : new Thickness(0);
                    touched.Add(op.target);
                }
                catch (Exception ex)
                {
                    Logging.warn("relayoutInsetOverlays: " + ex.GetType().Name);
                }
            }
            return touched;
        }

        // A native push (a pushed page, a modal page) FROM an overlay page must go through the ROOT NavigationPage: an
        // overlay page is not in the navigation tree, so its own Navigation is detached.
        protected INavigation hostNav
        {
            get
            {
                return (Application.Current?.MainPage as NavigationPage)?.Navigation ?? Navigation;
            }
        }

        // A page whose content comes AFTER ixian:onload (the conversation loads its messages on a background task) sets
        // this true in its constructor and calls signalPreloadReady() itself when it reveals.
        protected bool deferPreloadReady = false;

        // Set just before a preloaded page is presented. A page that renders again in OnAppearing reads it to skip
        // that first render: the staged load already did the work.
        protected bool presentedFromPreload = false;

        // The routing of live messages (Utils.getChatPage) must also see a conversation that is STAGING off-screen: its
        // WebView is live and takes UI pushes, so a message that arrives in that window is not lost.
        public static SpixiContentPage? getStagingPage()
        {
            lock (preloadLock)
            {
                return activePreload?.target;
            }
        }

        /// <summary>
        /// Called on the main thread the moment a staged page becomes visible. Empty by
        /// default; pages override it to time their own present (the [CDPERF] probe).
        /// </summary>
        protected internal virtual void onPreloadPresented() { }

        protected void signalPreloadReady()
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                op = activePreload;
            }
            if (op != null && op.target == this)
            {
                presentPreload(op, "ready");
            }
        }

        /* Make an overlay page ahead of time into the PARKED slot, with no present. Every guard fails closed (false =
         * nothing warmed, and the tap builds a new page): a lock is shown in place · a preload is in flight · a parked
         * page is there already · overlay mode does not hold · an overlay is open. The caller decides WHEN (HomePage:
         * after the first paint of the chats list). */
        public bool warmParkedOverlay(SpixiContentPage target, int timeoutMs = 6000)
        {
            lock (preloadLock)
            {
                if (modalOverlayOp != null || preloadPending || activePreload != null || parkedOverlay != null)
                {
                    try { target.Dispose(); } catch { }
                    return false;
                }
                SpixiContentPage? oh = overlayHost;
                bool overlayModeHolds = oh != null && oh == this
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == oh;
                if (!overlayModeHolds || overlayStack.Count > 0)
                {
                    try { target.Dispose(); } catch { }
                    return false;
                }
            }
            lock (preloadLock) { warmPending = true; warmClaimRequested = false; }
            pushPageLoaded(target, timeoutMs, "settings", -1, null, default, true, true);
            return true;
        }
        private static bool warmPending = false;   // the warm push is between the tap and staging

        /* A TAP on Account while the warm page is still STAGING must not be lost. If the preload in flight IS the warm
         * page of this type, change it to PRESENT on load: true = the caller is done (a present comes). The change is
         * made under preloadLock, before the park branch of presentPreload reads parkOnLoad; if the park already
         * happened, this returns false and the caller shows the parked page with representParkedOverlay. */
        private static bool warmClaimRequested = false;   // a claim in the preloadPending window
        public static bool claimWarmingOverlay<T>() where T : SpixiContentPage
        {
            lock (preloadLock)
            {
                if (activePreload != null && activePreload.parkOnLoad && activePreload.target is T)
                {
                    activePreload.parkOnLoad = false;
                    activePreload.p1Mark();   // [P1] diagnostic, temporary: the open of a claimed warm op counts from the tap
                    return true;
                }
                // preloadPending can be set before activePreload exists (the staging block of pushPageLoaded runs
                // on the main thread, at once or on a later turn): a tap in that window claims by this FLAG; the
                // staging block reads it, and the op presents on load.
                if (preloadPending && warmPending)
                {
                    warmClaimRequested = true;
                    return true;
                }
            }
            return false;
        }

        /// <summary>
        /// Open a screen with no flicker. Overlay mode (the host is registered and is the top of the native stack): the
        /// page loads unseen and is then SHOWN in place; else: load, then PushAsync. `tag` is a replace group (a new
        /// "chat" overlay closes the one before AFTER it is visible). A USER NAVIGATION WINS over a page that is staging:
        /// a background park (parkOnLoad) always yields; the SAME navigation again (the same navKey; two nulls never
        /// match) lets the load finish; any other one CANCELS what is staging and takes the slot. While the slot is only
        /// RESERVED, the call is handed to the main thread again (`supersedeRetries`). Under a lock the target is dropped.
        /// </summary>
        public void pushPageLoaded(SpixiContentPage target, int timeoutMs = 4000, string? tag = null, int column = -1, SpixiContentPage? replaces = null, Thickness stageMargin = default, bool parkOnClose = false, bool parkOnLoad = false, string? navKey = null, int revealDelayMs = 120, bool slideIn = false, int supersedeRetries = 2)
        {
            PreloadOp? superseded = null;
            lock (preloadLock)
            {
                // SECURITY: never stage or present an overlay while a lock is SHOWN IN PLACE, or while the cover of a
                // lock waits. Fail closed: drop the target (the caller navigates again after the unlock).
                if (lockCoverWaits() || modalOverlayOp != null)
                {
                    warmPending = false; warmClaimRequested = false;   // no warm flag stays set
                    try { target.Dispose(); } catch { }
                    return;
                }
                /* Nor while a lock is still STAGING: the supersede below would cancel the lock. Dropped as above. The age is
                 * that of the lock's reservation stamp (lockPreloadPendingAt, monotonic); S16SecRules.overlayRefused decides
                 * with it, so that a stage that never ends does not block navigation for ever. cancelPreload never cancels
                 * a lock in any case. */
                if (S16SecRules.overlayRefused(isLockStaging(), Environment.TickCount64 - lockPreloadPendingAt))
                {
                    warmPending = false; warmClaimRequested = false;
                    Logging.warn("pushPageLoaded: lock staging - dropped " + target.GetType().Name);
                    try { target.Dispose(); } catch { }
                    return;
                }
                if (preloadPending || activePreload != null)
                {
                    if (parkOnLoad)
                    {
                        // The background park always yields: it is there to make a LATER tap fast, and must not compete
                        // with a live one.
                        warmPending = false; warmClaimRequested = false;
                        try { target.Dispose(); } catch { }
                        return;
                    }
                    if (activePreload != null)
                    {
                        if (navKey != null && activePreload.navKey == navKey)
                        {
                            // The SAME navigation is already staging: let it finish. To cancel and stage again would
                            // start the load again and make a second tap SLOWER than one tap.
                            try { target.Dispose(); } catch { }
                            return;
                        }
                        // Another navigation of the user: take the slot. If the staged page has ALREADY claimed its
                        // present, tryFinish in cancelPreload returns false and it presents all the same; the new
                        // page then stages and, with the same tag, replaces it.
                        superseded = activePreload;
                        activePreload = null;
                        warmPending = false; warmClaimRequested = false;
                    }
                    else
                    {
                        // The reservation window: the slot is taken but no op is there to cancel. Hand the call to the
                        // main thread again: from another thread it runs on a later turn, after the staging block. On the
                        // main thread it runs at once, inside this call, and the slot is still reserved.
                        if (supersedeRetries > 0)
                        {
                            MainThread.BeginInvokeOnMainThread(() =>
                                pushPageLoaded(target, timeoutMs, tag, column, replaces, stageMargin, parkOnClose, parkOnLoad, navKey, revealDelayMs, slideIn, supersedeRetries - 1));
                            return;
                        }
                        Logging.warn("pushPageLoaded: the staging slot never freed; dropping " + target.GetType().Name);
                        try { target.Dispose(); } catch { }
                        return;
                    }
                }
                preloadPending = true;
                if (!parkOnLoad)
                {
                    navSeq++;   // a navigation (not the background park): newer than any pending cold re-run
                }
            }
            if (superseded != null)
            {
                // Before the staging block below (both go to the main thread in this order), so that the old stage
                // is out of the host grid before the new one is added.
                cancelPreload(superseded);
            }

            MainThread.BeginInvokeOnMainThread(() =>
            {
                // OVERLAY mode when a host is registered AND it is the top of the native stack (else the overlay
                // would be under the pushed page); if not, load and then PushAsync from this page.
                SpixiContentPage? oh;
                lock (preloadLock) { oh = overlayHost; }
                bool overlayMode = oh != null
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == oh;
                SpixiContentPage hostPage = overlayMode ? oh! : this;

                Grid? hostGrid = hostPage.Content as Grid;
                View? targetContent = target.Content;

                if (hostGrid == null || targetContent == null)
                {
                    // Nowhere to stage: a plain push.
                    lock (preloadLock) { preloadPending = false; warmPending = false; warmClaimRequested = false; }
                    presentPlain(target);
                    return;
                }

                ContentView stage = new ContentView
                {
                    Opacity = 0,
                    InputTransparent = true,
                    CascadeInputTransparent = true,
                    Margin = stageMargin,   // zero by default; the inset of the rail for the Account pane
                    // The surface of a WebView2 lags behind a resize: paint the stage with the page's own surface, so
                    // that a strip that shows for a moment matches the shell. A page that owns its ground → transparent.
                    BackgroundColor = target.ownsStageGround ? Colors.Transparent : target.pageSurfaceColor,
                };

                // A CHAINED push takes the tag and the column of the overlay that it replaces when the caller left the
                // defaults: AppNewPage and AppDetailsPage cannot see the host's columns, and the default (-1) would
                // make the next screen take the full window. Presentation only; with no op in the stack, -1 stays.
                if (replaces != null && tag == null && column < 0)
                {
                    PreloadOp? prev;
                    lock (preloadLock) { prev = overlayStack.Find(o => o.target == replaces); }
                    if (prev != null)
                    {
                        tag = prev.tag;
                        column = prev.column;
                    }
                }

                PreloadOp op = new PreloadOp(hostPage, target, stage, targetContent, hostGrid);
                op.overlayMode = overlayMode;
                op.tag = tag;
                op.column = column;
                op.replaces = replaces;
                op.stageMargin = stageMargin;   // the memory of the geometry (see PreloadOp.stageMargin)
                // Parking is only for the overlay presentation in place: a page of the push fallback leaves the host
                // grid at its present.
                op.parkOnClose = parkOnClose && overlayMode;
                op.parkOnLoad = parkOnLoad && overlayMode;   // a fallback with no overlay cannot park: it presents
                op.navKey = navKey;                         // the key for "the same navigation again"
                op.revealDelayMs = revealDelayMs < 0 ? 0 : revealDelayMs;
#if ANDROID
                /* A COLD open of a chat from the list (no spare) takes the same hold as the spare: its opaque stage would
                 * else be shown before the native WebView has drawn. Only a SingleChatPage with the tag "chat", in overlay
                 * mode, with no chat open. */
                bool chatOpenNow;
                lock (preloadLock) { chatOpenNow = overlayStack.Exists(o => o.target is SingleChatPage); }
                if (overlayMode && tag == "chat" && target is SingleChatPage && !chatOpenNow)
                {
                    op.holdUntilDrawn = true;   // its permanent container comes from applyStageContainer below
                }
                /* A chat → chat swap is HELD too. The same-tag sweep would close the old chat in the same turn, and the
                 * transparent new chat would show the list: so that sweep is deferred to the release of the hold
                 * (PreloadOp.deferredStale, closeDeferredStale). Android only, as the hold. */
                else if (overlayMode && tag == "chat" && target is SingleChatPage && chatOpenNow)
                {
                    op.holdUntilDrawn = true;
                    op.deferredStale = new List<PreloadOp>();
                }
                /* Every overlay stage gets a permanent container and no input cascade (see warmSpareChat): the input
                 * changes of reveal and close then never give its WebView a new parent. Applied below, when op.slideIn is
                 * known. */
                /* A pending chat-info ride belongs to THIS push only when it is the held chat → chat swap of the
                 * full-screen layout; any other chat push drops it (chat info then closes in the usual way). */
                if (target is SingleChatPage)
                {
                    rideStaged(op, op.deferredStale != null && column < 0);
                }
#endif
                /* The slide. The per-op flag is the caller's (chat info sets it, on every platform). On a PHONE there is
                 * one rule more: an overlay in place that takes the whole screen (column < 0) slides in from the trailing
                 * edge; a pane that is pinned to a column never slides. The slide-out reads the same flag. Desktop: the
                 * change of opacity, unless the caller asked for the slide. The push FALLBACK is not here on purpose: a
                 * plain PushAsync has the platform's own transition. */
                bool mobilePlatform = Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android
                    || Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS;
                // Account is a tab beside Apps and Wallet, so the phone rule leaves the tag "settings" out. A page that is
                // pushed FROM Account is a subscreen and slides.
                bool peerTab = tag == "settings";
                // The conversation (tag "chat") is out of the phone rule too: it opens with no slide. The same flag rules the
                // exit: its close is instant, but an iOS back, which slides.
                bool conversation = tag == "chat";
                op.slideIn = overlayMode && (slideIn || (mobilePlatform && column < 0 && !peerTab && !conversation));   // only the present in place can slide; on a phone every subscreen does, but not a tab and not the conversation
                // The warm flags are cleared at EVERY outcome of the staging: a warmPending that stays set would make a
                // later claim return true with no present to come.
                lock (preloadLock)
                {
                    warmPending = false;
                    if (warmClaimRequested)
                    {
                        warmClaimRequested = false;            // a tap landed inside the pending window
                        if (op.parkOnLoad)
                        {
                            op.parkOnLoad = false;             // present on load instead of parking
                        }
                    }
                }
#if ANDROID
                /* The permanent container of an overlay stage (applyStageContainer); a held or parking stage always keeps one.
                 * The Developer mode "None" applies ONLY to a stage that slides in, and for its probe only: such a stage has
                 * input from its start (PreloadOp.inputFixed). Applied before hostGrid.Children.Add (no handler yet). */
                if (overlayMode)
                {
                    op.containerWord = applyStageContainer(stage, S11ChatRules.stageNeedsInputFlip(op.holdUntilDrawn, op.parkOnClose || op.parkOnLoad, op.slideIn));
                    op.inputFixed = op.containerWord == "none";
                    stage.CascadeInputTransparent = false;
                }
#endif

                try
                {
                    // Take the content off the page that is not shown, so that to put it back later is a real change of
                    // the property (its Parent must be the page again before a push).
                    target.Content = null;
                    stage.Content = targetContent;
                    if (column >= 0 && hostGrid.ColumnDefinitions.Count > column)
                    {
                        // Pinned overlay (desktop detail column); rows still span.
                        Grid.SetColumn(stage, column);
                    }
                    else if (hostGrid.ColumnDefinitions.Count > 1)
                    {
                        Grid.SetColumnSpan(stage, hostGrid.ColumnDefinitions.Count);
                    }
                    if (hostGrid.RowDefinitions.Count > 1)
                    {
                        Grid.SetRowSpan(stage, hostGrid.RowDefinitions.Count);
                    }
                    lock (preloadLock)
                    {
                        activePreload = op;
                        preloadPending = false;
                    }
                    hostGrid.Children.Add(stage);   // WebView gets a handler → starts loading
                }
                catch (Exception ex)
                {
                    Logging.error("Preload staging failed, falling back to plain push: " + ex.GetType().Name);
                    lock (preloadLock)
                    {
                        activePreload = null;
                        preloadPending = false;
                    }
                    try
                    {
                        hostGrid.Children.Remove(stage);
                        stage.Content = null;
                    }
                    catch { }
                    try { target.Content = targetContent; } catch { }
                    rideCancelled(op);   // a ride never lives longer than the staging of its owner: chat info then closes in the usual way
                    presentPlain(target);
                    return;
                }

                // Failsafe: never leave the user waiting on a shell that won't signal.
                Task.Delay(timeoutMs).ContinueWith(_ =>
                {
                    presentPreload(op, "timeout");
                });
            });
        }

        /* ————— The modal variant (the lock screen) ——————————————————————————————————————
         * The same staging as pushPageLoaded, but the target is shown in place over everything, or presented with
         * PushModalAsync on the ROOT navigation (presentPreload decides). Two differences, both on purpose:
         *   1. It NEVER drops the target. If another preload is in flight, if there is no grid to stage in, or if the
         *      staging throws, the fallback is a plain modal push AT ONCE: a lock always comes.
         *   2. A shorter timeout: a lock must not wait long for its shell.
         * SECURITY: staging changes only WHEN the lock shows. The auth logic and the unlock events are not touched,
         * and the staged page keeps its own WebView (SECURITY.md §1). */
        public void pushModalLoaded(SpixiContentPage target, int timeoutMs = 1200)
        {
            lock (preloadLock)
            {
                if (preloadPending || activePreload != null)
                {
                    navSeq++;   // the busy fallback is a navigation too (a lock over a pending cold re-run)
                    presentPlainModal(target);
                    return;
                }
                preloadPending = true;
                navSeq++;   // newer than any pending cold re-run
                // The lock is RESERVED from here until activePreload exists (the staging block below: a later
                // turn when the caller is not on the main thread). Every exit below clears it.
                lockPreloadPending = target is LockPage;
                lockPreloadPendingAt = Environment.TickCount64;
            }

            MainThread.BeginInvokeOnMainThread(() =>
            {
                // Stage in THIS page's grid. The Content of an OVERLAY page is null (it is in the host's stage), so the
                // fallback is the grid of the overlay host; else a plain modal push (never drop a lock).
                SpixiContentPage hostPage = this;
                Grid? hostGrid = this.Content as Grid;
                if (hostGrid == null)
                {
                    SpixiContentPage? oh;
                    lock (preloadLock) { oh = overlayHost; }
                    if (oh != null)
                    {
                        hostPage = oh;
                        hostGrid = oh.Content as Grid;
                    }
                }
                View? targetContent = target.Content;

                if (hostGrid == null || targetContent == null)
                {
                    lock (preloadLock) { preloadPending = false; lockPreloadPending = false; }
                    presentPlainModal(target);
                    return;
                }

                ContentView stage = new ContentView
                {
                    Opacity = 0,
                    InputTransparent = true,
                    CascadeInputTransparent = true,
                    BackgroundColor = target.pageSurfaceColor,   // the backing while the WebView resizes (the lock: its own dark)
                    // A LOCK covers EVERYTHING, the native ring and bar stage of a live call included (Z_CALL_SURFACE).
                    ZIndex = CallPage.Z_CALL_SURFACE * 2,
                };

                PreloadOp op = new PreloadOp(hostPage, target, stage, targetContent, hostGrid);
                op.modalMode = true;

                try
                {
                    target.Content = null;
                    stage.Content = targetContent;
                    if (hostGrid.ColumnDefinitions.Count > 1)
                    {
                        Grid.SetColumnSpan(stage, hostGrid.ColumnDefinitions.Count);
                    }
                    if (hostGrid.RowDefinitions.Count > 1)
                    {
                        Grid.SetRowSpan(stage, hostGrid.RowDefinitions.Count);
                    }
                    lock (preloadLock)
                    {
                        activePreload = op;
                        preloadPending = false;
                        lockPreloadPending = false;   // activePreload answers from here
                    }
                    hostGrid.Children.Add(stage);   // WebView gets a handler → starts loading

                    // While the lock stages, the screen of before must not take INPUT either. Do not rely on the
                    // hit-testing of the unseen stage (iOS skips views with alpha 0): freeze the host. Given back on
                    // every path: present, timeout, abandoned and exception (the `finally` of presentPreload) and the
                    // catch below.
                    hostGrid.InputTransparent = true;
                    hostGrid.CascadeInputTransparent = true;
                    syncKeyCover();   // the freeze above stops the pointer only; this stops the keys
                }
                catch (Exception ex)
                {
                    Logging.error("Modal preload staging failed, falling back to plain modal push: " + ex.GetType().Name);
                    lock (preloadLock)
                    {
                        activePreload = null;
                        preloadPending = false;
                        lockPreloadPending = false;
                    }
                    try
                    {
                        hostGrid.InputTransparent = false;
                        hostGrid.Children.Remove(stage);
                        stage.Content = null;
                    }
                    catch { }
                    syncKeyCover();
                    try { target.Content = targetContent; } catch { }
                    presentPlainModal(target);
                    return;
                }

                Task.Delay(timeoutMs).ContinueWith(_ =>
                {
                    presentPreload(op, "timeout");
                });
            });
        }

        private void presentPlainModal(SpixiContentPage target)
        {
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    await hostNav.PushModalAsync(target, Config.defaultXamarinAnimations);
                    if (target is LockPage)
                    {
                        hidePrivacyShield();   // the lock is on the screen: uncover
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Exception while modally pushing " + target.GetType().Name + ": " + ex.GetType().Name);
                    // Fail CLOSED: a LOCK that failed to present clears the app's lock latch (onLockPresentFailed), so
                    // that a later resume locks again.
                    if (target is LockPage)
                    {
                        (Application.Current as App)?.onLockPresentFailed();
                        hidePrivacyShield();   // with the latch clear, the cover has no lock to wait for
                    }
                }
            });
        }

        // The park decision reads parkOnLoad UNDER the lock, so that a claimWarmingOverlay at the same time (a tap on
        // Account in the load) surely turns the park into a present.
        private static bool parkOnLoadNow(PreloadOp op)
        {
            lock (preloadLock) { return op.parkOnLoad; }
        }

        /* [P1] diagnostic, temporary: "[P1] open <kind> present ms= overlay= slide=" and the frame window. ms counts
         * from the construction of the op (or from the spare attach). */
        private static void p1Present(PreloadOp op, bool overlay)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            string kind = P1Perf.kind(op.target);
            P1Perf.line("open " + kind + " present ms=" + P1Perf.msSince(op.p1Start)
                + " overlay=" + (overlay ? "1" : "0") + " slide=" + (overlay && op.slideIn ? "1" : "0")
                + (op.containerWord.Length > 0 ? " container=" + op.containerWord : ""));   // clip | shadow | none (fixed words)
            P1Perf.framesAfter("open-" + kind);
            if (op.p1FromSpare)
            {
                op.target.p1SpareAfterArm();   // [P1] probe, temporary
            }
        }

        /* [P1] probe, temporary; dev builds only (armed only when P1Perf.enabled). For P1SpareAfterWindowMs after the
         * present of a SPARE, every C# → shell push of THIS page is logged as "[P1] spare-after push=<verb> t=<ms>
         * q=<0|1>" (q=1 = queued: the shell was not loaded), a named work item as "[P1] spare-after work=<word> t=<ms>",
         * and the window ends with "[P1] spare-after end n=<pushes>". <verb> is the name of the executeUiCommand
         * function from the code, in lower case and cut to [a-z0-9_]{1,30} ("js" for a raw script): never an
         * argument, a name or an address. */
        private const long P1SpareAfterWindowMs = 600;
        private long p1SpareAfterT0 = 0;    // Stopwatch timestamp of the arm; 0 = not armed (Interlocked: pushes come from any thread)
        private int p1SpareAfterPushes = 0;

        internal void p1SpareAfterArm()
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            long t0 = P1Perf.now();
            System.Threading.Interlocked.Exchange(ref p1SpareAfterPushes, 0);
            System.Threading.Interlocked.Exchange(ref p1SpareAfterT0, t0);
            P1Perf.line("spare-after armed window=" + P1SpareAfterWindowMs);
            Task.Delay((int)P1SpareAfterWindowMs).ContinueWith(_ =>
            {
                // only the arm that started this timer closes the window (a re-arm owns its own)
                if (System.Threading.Interlocked.CompareExchange(ref p1SpareAfterT0, 0, t0) == t0)
                {
                    P1Perf.line("spare-after end n=" + System.Threading.Volatile.Read(ref p1SpareAfterPushes));
                }
            });
        }

        /** [P1] probe, temporary: a named work item inside the window. `what` is a literal word of the code. */
        internal void p1SpareAfterWork(string what)
        {
            long ms = p1SpareAfterMs();
            if (ms >= 0)
            {
                P1Perf.line("spare-after work=" + what + " t=" + ms);
            }
        }

        /** ms since the arm while the window is open, else -1. */
        private long p1SpareAfterMs()
        {
            if (!P1Perf.enabled)
            {
                return -1;
            }
            long t0 = System.Threading.Interlocked.Read(ref p1SpareAfterT0);
            if (t0 == 0)
            {
                return -1;
            }
            long ms = P1Perf.msSince(t0);
            return ms <= P1SpareAfterWindowMs ? ms : -1;
        }

        /** The push's verb: the executeUiCommand function name, lowercased, [a-z0-9_] only, ≤ 30; "js" otherwise. */
        internal static string p1VerbOf(string msg)
        {
            const string head = "executeUiCommand(";
            if (msg == null || !msg.StartsWith(head, StringComparison.Ordinal))
            {
                return "js";
            }
            var sb = new System.Text.StringBuilder();
            for (int i = head.Length; i < msg.Length && sb.Length < 30; i++)
            {
                char c = char.ToLowerInvariant(msg[i]);
                if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '_')
                {
                    sb.Append(c);
                }
                else
                {
                    break;
                }
            }
            return sb.Length > 0 ? sb.ToString() : "js";
        }

        private void p1SpareAfterPush(string msg, bool queued)
        {
            long ms = p1SpareAfterMs();
            if (ms < 0)
            {
                return;
            }
            System.Threading.Interlocked.Increment(ref p1SpareAfterPushes);
            P1Perf.line("spare-after push=" + p1VerbOf(msg) + " t=" + ms + " q=" + (queued ? "1" : "0"));
        }

        private static void presentPreload(PreloadOp op, string reason)
        {
            if (!op.tryFinish())
            {
                return;
            }
            if (reason == "timeout")
            {
                Logging.warn("Preload of " + op.target.GetType().Name + " timed out — presenting anyway.");
            }

            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    // Let the shell paint the data that its onload handler pushed before the page becomes visible.
                    // Per op: a page that paints a SKELETON at its start asks for 0 and shows it.
                    if (op.revealDelayMs > 0)
                    {
                        // The shell's ixian:painted ends the wait early. WhenAny, never WhenAll: the timer must still
                        // end the wait for a shell that does not signal.
                        await Task.WhenAny(Task.Delay(op.revealDelayMs), op.painted.Task);
                    }

                    if (op.abandoned)
                    {
                        // The staged page gave up while the present was queued: never show a dead page.
                        op.hostGrid.Children.Remove(op.stage);
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;
                        op.target.Dispose();
                    }
                    else if (op.modalMode)
                    {
                        // MODAL present (the lock screen). A PushModalAsync attaches the WebView again, which shows on
                        // WinUI. So the lock is SHOWN IN PLACE (a change of opacity, nothing is attached) when its host
                        // is the top page of the stack with no modal page above: its stage has the highest ZIndex of
                        // the host grid, so it covers the host, every open overlay and the call surface. With a native
                        // page or a modal page above, the real modal push is used.
                        INavigation? rootNav = (Application.Current?.MainPage as NavigationPage)?.Navigation;
                        bool canShowInPlace;
                        lock (preloadLock)
                        {
                            // SECURITY: a lock is shown in place ONLY over the registered overlay host: that page
                            // swallows back while a lock is up, and pushPageLoaded stages no overlay then. Over any
                            // other host, the real PushModalAsync is used: the ModalStack is above the page tree, and
                            // LockPage's own OnBackButtonPressed swallows back there.
                            canShowInPlace = rootNav != null
                                && op.host == overlayHost
                                && rootNav.NavigationStack.LastOrDefault() == op.host
                                && rootNav.ModalStack.Count == 0
                                && modalOverlayOp == null;
                        }

                        if (canShowInPlace)
                        {
                            op.stage.InputTransparent = false;
                            syncKeyCover();   // before the lock is seen: a view that came since the staging is covered too
                            op.stage.Opacity = 1;
                            lock (preloadLock) { modalOverlayOp = op; if (activePreload == op) activePreload = null; }   // shown, no longer staging; closed via closeModalOverlay (LockPage)
                            syncKeyCover();   // the lock takes the focus
                            // The lock's stage is visible ABOVE the privacy shield now: uncover. The lock is the cover
                            // from here.
                            hidePrivacyShield();
                            // OnAppearing does not come for a present in place: tell the page that it is visible now.
                            try { op.target.onPresentedInPlace(); }
                            catch (Exception ex) { Logging.warn("onPresentedInPlace failed: " + ex); }
                        }
                        else
                        {
                            // Detach the stage, give the page its Content back and push it as a modal page on the ROOT
                            // navigation: it is fully painted.
                            op.hostGrid.Children.Remove(op.stage);
                            op.stage.Content = null;
                            op.target.Content = op.targetContent;

                            op.target.presentedFromPreload = true;
                            // A lock must never be silently dropped — root nav, else the host's.
                            await (rootNav ?? op.host.Navigation).PushModalAsync(op.target, Config.defaultXamarinAnimations);
                            hidePrivacyShield();   // the modal page is on the screen: uncover

                            // Apply the platform chrome again now that the page is really attached (the iOS insets
                            // read 0 while it was staged), as the push path does.
                            await Task.Delay(250);
                            op.target.applyPlatformPageChrome();
                        }
                    }
                    else if (op.overlayMode && parkOnLoadNow(op))
                    {
                        // WARM PARK: loaded, data pushed, never shown. The stage stays hidden in the host grid, as a
                        // page that was parked on close; representParkedOverlay shows it at the first tap on Account.
                        // A page that came here by the timeout (or with pageLoaded false) is not kept: it is disposed,
                        // and the tap builds a new one. If the parked slot was taken meanwhile, that one wins: never
                        // two. Nothing is parked while a lock is shown in place.
                        bool parkedNow = false;
                        lock (preloadLock)
                        {
                            if (reason != "timeout" && op.target.pageLoaded && parkedOverlay == null && modalOverlayOp == null)
                            {
                                parkedOverlay = op;
                                parkedNow = true;
                            }
                        }
                        if (!parkedNow)
                        {
                            op.hostGrid.Children.Remove(op.stage);
                            op.stage.Content = null;
                            op.target.Content = op.targetContent;
                            op.target.Dispose();
                            Logging.info("warm park skipped (" + reason + ")");
                        }
                        else
                        {
                            Logging.info("warm park ready: " + op.target.GetType().Name);
                        }
                        // The page loaded OFF-SCREEN, and the chrome pass of its load painted the one pair of Android
                        // bars from ITS surface: the page that the user sees takes the bars back. A NULL fallback, not
                        // op.host: with a fallback the resolver never looks at the CurrentPage of the root navigation,
                        // and a page that was pushed in the warm window would get the host's bars.
                        try { repaintSystemBars(visibleSurfacePage(null)); }
                        catch (Exception ex) { Logging.warn("warm park repaint: " + ex.GetType().Name); }
                    }
                    else if (op.overlayMode)
                    {
                        // OVERLAY present: the view is already attached and painted, so to show it is a change of
                        // properties. The content stays in the stage until the close. The stage has NO input at the
                        // start of the entry: a stage that slides in starts almost transparent, and a tap must not go
                        // to a page that the user cannot see. Set to true here on purpose, not taken from the
                        // construction. revealStage gives the input back (the three places: see representParkedOverlay).
                        // Never remove those and keep this line: the overlay would never take input.
                        if (!op.inputFixed) op.stage.InputTransparent = true;
                        // revealStage shows the stage (with the slide when the op has it) and gives the input back.
                        revealStage(op);
                        lock (preloadLock)
                        {
                            overlayStack.Add(op);
                        }

                        // The page's own hook: it is visible now.
                        try
                        {
#if WINDOWS
                            op.target.wv2Stamp("present");   // [WV2] diagnostic
#endif
                            op.target.onPreloadPresented();
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("onPreloadPresented failed: " + ex.GetType().Name);
                        }
                        p1Present(op, true);   // [P1] diagnostic, temporary
                        // The layout work of the HOST for the present, in the same frame in which the overlay becomes
                        // visible. It runs BEFORE the same-tag close below, so that the onOverlayClosed of a replaced
                        // pane sees the new one already open.
                        try
                        {
                            op.host.onOverlayPresented(op.target);
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("onOverlayPresented failed: " + ex.GetType().Name);
                        }

                        // Same-tag replacement (a switch of chats): close the overlay of this tag that was open
                        // before, only AFTER the new one is visible. The op that this one REPLACES is not in this
                        // sweep (a chained push has the tag of the overlay that it replaces): the `replaces` branch
                        // below is the ONE owner of that teardown.
                        if (op.tag != null)
                        {
                            List<PreloadOp> stale;
                            lock (preloadLock)
                            {
                                stale = overlayStack.FindAll(o => o != op && o.target != op.replaces && o.tag == op.tag);
                            }
                            if (op.deferredStale != null && op.holdUntilDrawn)
                            {
                                op.deferredStale.AddRange(stale);   // closed when the grounds of the new chat come back (closeDeferredStale)
                                // The old chat stays visible but loses its input, so that a tap for the new chat does not land
                                // in the old conversation (its stage has the permanent container and no cascade: no new parent).
                                foreach (PreloadOp s in stale)
                                {
                                    s.swappedOut = true;
                                    try { s.stage.InputTransparent = true; } catch (Exception) { }
                                    dropHoldShield(s);   // swapped out: the shield of the new chat covers the hold
                                }
                            }
                            else
                            {
                                foreach (PreloadOp s in stale)
                                {
                                    closeOverlay(s);
                                }
                            }
                            takeRide(op, stale);   // the chat info that rides this swap stays visible until the deferred close (nothing without an owned ride)
                        }

                        // Chained navigation: close or remove the page that this one replaces, also only now that
                        // the new one is visible.
                        if (op.replaces != null)
                        {
                            PreloadOp? replacedOverlay;
                            lock (preloadLock)
                            {
                                replacedOverlay = overlayStack.Find(o => o.target == op.replaces);
                            }
                            if (replacedOverlay != null)
                            {
                                closeOverlay(replacedOverlay);
                            }
                            else
                            {
                                op.host.removePage(op.replaces);   // the caller was a pushed page
                            }
                        }

                        // An overlay never gets OnAppearing: run the refresh of a page that has become visible here.
                        try
                        {
                            UIHelpers.refreshAppRequests = true;
#if IOS
                            // The chat is presented through THIS code on iOS too, so OnAppearing does not come for
                            // it: attach the keyboard observer here (idempotent).
                            op.target.attachKeyboardInsetObserver();
#endif
                            op.target.updateScreen();
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("Overlay updateScreen failed: " + ex.GetType().Name);
                        }
                    }
                    else
                    {
                        // PUSH fallback (no overlay host, or a page is pushed above it): detach the stage, give the
                        // Content back to the page and push it.
                        op.hostGrid.Children.Remove(op.stage);
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;

                        if (op.host.Navigation.NavigationStack.Contains(op.host))
                        {
                            op.target.presentedFromPreload = true;
                            await op.host.Navigation.PushAsync(op.target, Config.defaultXamarinAnimations);
                            p1Present(op, false);   // [P1] diagnostic, temporary: the present of the push fallback (overlay=0)

                            // Chained navigation: push the new page, then remove the caller under it.
                            if (op.replaces != null)
                            {
                                op.target.removePage(op.replaces);
                            }

                            // Apply the platform chrome again now that the page is really attached: the iOS safe
                            // area read zero while it loaded off-screen.
                            await Task.Delay(250);
                            op.target.applyPlatformPageChrome();
                        }
                        else
                        {
                            // The user went elsewhere while the page was staging: drop it and tear the hidden
                            // WebView down. The load of the staged page already painted the system-bar strip, so
                            // give the strip back to the host.
                            op.target.Dispose();
                            repaintSystemBars(overlayHost);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Preload present failed: " + ex.GetType().Name);
                    // Fail CLOSED: see presentPlainModal.
                    if (op.modalMode && op.target is LockPage)
                    {
                        (Application.Current as App)?.onLockPresentFailed();
                        // With the latch clear, no lock comes to take the cover away: uncover.
                        hidePrivacyShield();
                    }
                    try { op.target.Dispose(); } catch { }
                }
                finally
                {
                    // Give the host that pushModalLoaded froze its input back, at EVERY outcome (ready, timeout,
                    // abandoned, exception). Only for a modal op.
                    if (op.modalMode)
                    {
                        try { op.hostGrid.InputTransparent = false; } catch { }
                        lock (preloadLock) { if (activePreload == op) activePreload = null; }   // no longer staging: the sync below reads it
                        syncKeyCover();   // every other end of a staged lock: the modal push, abandoned, a throw
                    }
                    lock (preloadLock) { if (activePreload == op) { activePreload = null; } }
                    // Every outcome of an op that OWNS a ride and did not reach takeRide (abandoned, the push fallback, an
                    // exception before the sweep) drops the ride: chat info then closes in the usual way. After takeRide
                    // the slot is empty and this does nothing.
                    rideCancelled(op);
                }
            });
        }

        /* The slide clock: one duration and one curve for every screen that slides in, by its flag or by the phone rule,
         * so that they cannot differ. The curve is the --easing-standard of tokens.css (ScreenSlideEasing below); a pin
         * holds the two equal. The exit is shorter than the entry, on purpose. */
        private const uint ScreenSlideInMs = 220;
        /* The mirror exit. subscreen-slide.css and .js have the same pair of durations; a pin holds the four equal. */
        private const uint ScreenSlideOutMs = 160;
        /* Every slide-in is a SLIDE and a FADE: a travel of this part of the stage width, with opacity 0 → 1 on the same
         * clock and curve; the mirror exit fades out over the same travel. The slide of a subscreen inside a shell
         * (subscreen-slide.css) has the same travel and the same opacity ramp, and a pin holds the two equal. */
        private const double SlideTravel = 0.4;

        /* How long the stage that enters has NO input, in ms: about two frames, the time in which it is almost
         * transparent. Then liftStageInput gives the input back while most of the animation still runs: a tap then lands
         * on what the user sees (the platform hit-tests a translated view where it is drawn; read, not measured here).
         * The `finally` of slideStageIn gives the input back too, and must stay: this timer can starve or its post can
         * be dropped, and a stage that ends with no input is a page that cannot be tapped. */
        private const int SlideInputDeadMs = 32;

        /// <summary>The `--easing-standard` cubic-bezier(0.2, 0, 0, 1), solved for MAUI.</summary>
        private static readonly Easing ScreenSlideEasing = new Easing(x =>
        {
            // control points: P0 (0,0) · P1 (0.2, 0) · P2 (0, 1) · P3 (1,1)
            const double x1 = 0.2, y1 = 0.0, x2 = 0.0, y2 = 1.0;
            static double curve(double t, double a, double b) =>
                3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t;
            if (x <= 0) return 0;
            if (x >= 1) return 1;
            // bisection: monotone in t, 30 halvings is ~1e-9 and cannot diverge the way a
            // Newton step can on a curve whose derivative reaches zero at the ends
            double lo = 0, hi = 1, t = x;
            for (int i = 0; i < 30; i++)
            {
                t = (lo + hi) / 2;
                if (curve(t, x1, x2) < x) { lo = t; } else { hi = t; }
            }
            return curve(t, y1, y2);
        });

#if ANDROID
        /* The longest that the hold of a chat present waits (for the paint answer of the shell, or for the visual-state
         * callback). After it the hold is released all the same (the stage gets input; the log line says why=cap). On the
         * default path the grounds then still wait for the draw of the WebView, at most S11ChatRules.GroundCapMs more
         * (S12GroundWait). */
        private const int HoldCapMs = 250;

        /* SHOW the stage now with every ground under the chat WebView TRANSPARENT (the stage and the page content in
         * it; the MAUI and the native WebView too, for a page that does not keep them transparent), so that the page
         * below stays visible until the chat has drawn. chat.html paints its own opaque ground, so the first chat frame
         * covers that page. The order: grounds transparent, then the tap shield, then Opacity 1. At the end of the hold
         * the stage gets input, but only if no close and no swap-out started. The grounds ALWAYS come back, also on a
         * close (they are the backing for a resize): at once, or on the default path after the draw (S12GroundWait). */
        private static void holdStageUntilDrawn(PreloadOp op)
        {
            Android.Webkit.WebView? native = null;
            try { native = nativeWebViewOf(op.target._webView); } catch (Exception) { }   // the renderer's Control
            string nbgPre = P1Perf.enabled ? nativeGroundToken(native) : "none";   // [P1] diagnostic, temporary: the native base at the start of the hold
            setHoldGrounds(op, native, true);
            addHoldShield(op);   // BEFORE the stage shows: a tap in the hold lands on the shield, not on the page below
            op.stage.Opacity = 1;
            PreloadOp held = op;
            Android.Webkit.WebView? heldView = native;
            /* Two paths. Default: the hold asks the chat shell for a new paint (the paintAck push; the shell answers
             * with ixian:painted) and releases after that answer, or at HoldCapMs (S11PaintHold); the grounds stay
             * transparent until S12GroundWait ends. With the Developer switch "candidate off": the path below
             * (PresentHold). Two more Developer switches skip the write of the grounds or the change of input at the
             * release (each then runs FlashDeferMs later). The switches work in dev mode only. */
            int flash = flashBitsNow();
            int seq = ++op.holdSeq;   // the number of this hold on the stage
            S11FlashProbe? probe = S11FlashProbe.start(native);
            if (!S11ChatRules.flashOn(flash, S11ChatRules.FlashCandidateOff))
            {
                p1HoldProbe(op);   // [P1] diagnostic, temporary: the probe, before the hold
                S11PaintHold.start(held, heldView, HoldCapMs, (frames, ms, why, vscSeen, ackAt, stale) =>
                    releaseHeld(held, heldView, nbgPre, frames, ms, why, flash, true, vscSeen, ackAt, stale, seq, probe));
                return;
            }
            p1HoldProbe(op);   // [P1] diagnostic, temporary: the probe, always before the hold
            Spixi.PresentHold.start(native, HoldCapMs, (frames, ms, why) =>
            {
                if (S11ChatRules.flashOn(flash, S11ChatRules.FlashSkipGrounds | S11ChatRules.FlashSkipInput))
                {
                    releaseHeld(held, heldView, nbgPre, frames, ms, why, flash, false, why == S11ChatRules.WhyVsc, -1, 0, seq, probe);   // a skip switch on this path
                    return;
                }
                probe?.released(why, frames, ms, false, why == S11ChatRules.WhyVsc, -1, 0, flash);   // [P1] diagnostic, temporary: the release tick
                try
                {
                    setHoldGrounds(held, heldView, false);
                }
                catch (Exception) { }
                try
                {
                    if (!held.closing && !held.swappedOut)
                    {
                        held.stage.InputTransparent = false;   // its own try: a failed write of the grounds never leaves the chat with no input
                    }
                }
                catch (Exception) { }
                dropHoldShieldFor(held, seq);   // the hold is over: the stage takes the taps (or it is closing or swapped out)
                if (P1Perf.enabled)
                {
                    // [P1] diagnostic, temporary: did the release change the base of the native WebView?
                    P1Perf.line("hold release bg=" + (held.target.keepsNativeWebViewTransparent || heldView == null ? "kept" : "set"));
                    // [P1] diagnostic, temporary: the native base at the start of the hold and after the release
                    P1Perf.line("hold nbg pre=" + nbgPre + " post=" + nativeGroundToken(heldView) + " vg=" + groundTokenOf((heldView?.Parent as Android.Views.View)?.Background));
                }
                Logging.info("[CDPERF] chat held frames={0} ms={1} why={2}", frames, ms, why);   // [CDPERF] diagnostic, temporary
            });
        }

        /* [P1] diagnostic, temporary: what the hold sees when it starts. pv = the class name of the platform view,
         * [a-z0-9] only, at most 37 characters (so "pv=<name>" fits 40), or "none". nat = 1 when nativeWebViewOf found
         * the android.webkit.WebView that the hold drives. */
        private static void p1HoldProbe(PreloadOp op)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            try
            {
                WebView? wv = op.target._webView;
                object? pv = wv?.Handler?.PlatformView;
                string pvName = "none";
                if (pv != null)
                {
                    System.Text.StringBuilder sb = new System.Text.StringBuilder();
                    foreach (char c in pv.GetType().Name.ToLowerInvariant())
                    {
                        if (sb.Length >= 37) break;   // `pv=` + 37 = the 40-char token cap
                        if ((c >= 'a' && c <= 'z') || (c >= '0' && c <= '9')) sb.Append(c);
                    }
                    if (sb.Length > 0) pvName = sb.ToString();
                }
                P1Perf.line("a1 hold webview=" + (wv != null ? "1" : "0")
                    + " handler=" + (wv?.Handler != null ? "1" : "0")
                    + " pv=" + pvName
                    + " incontent=" + (op.stage.Content == op.targetContent ? "1" : "0")
                    + " stageh=" + (op.stage.Handler != null ? "1" : "0")
                    + " page=" + P1Perf.kind(op.target)
                    + " nat=" + (nativeWebViewOf(wv) != null ? "1" : "0"));
            }
            catch (Exception)
            {
            }
        }

        /** The grounds under the chat WebView: transparent while held, the page surface after. */
        private static void setHoldGrounds(PreloadOp op, Android.Webkit.WebView? native, bool held)
        {
            op.groundsHeld = held;
            Color ground = held ? Colors.Transparent : op.target.pageSurfaceColor;
            op.stage.BackgroundColor = ground;
            op.targetContent.BackgroundColor = ground;
            // The chat's MAUI WebView ground is NEVER written here: with the compat renderer the write goes to a layer
            // of the WebView stack. applyPageSurfaceColor keeps it transparent; the stage and the content are the backing.
            if (op.target._webView != null && !op.target.keepsNativeWebViewTransparent)
            {
                op.target._webView.BackgroundColor = ground;
            }
            // The chat's NATIVE base stays transparent through the whole hold: a change of the base colour makes
            // Chromium raster again. Only a page that does not keep it transparent gets it back.
            if (native != null && !op.target.keepsNativeWebViewTransparent)
            {
                native.SetBackgroundColor(held ? Android.Graphics.Color.Transparent
                    : Android.Graphics.Color.ParseColor(op.target.pageSurfaceColorString));
            }
            if (!held)
            {
                // The old chat of a held swap leaves just after the grounds of the new chat come back, so that only a
                // chat is ever under the transparent grounds of the new chat.
                closeDeferredStale(op);
            }
        }

        /* The tap shield of the hold (Android). In the hold the stage has no input and is transparent. The shield is a
         * transparent sibling just UNDER the held stage in hostGrid (the same column, row, span and margin) that takes
         * the taps, so that they do not reach the page below; a live stage above it still takes every tap first. It is
         * out of accessibility. hostGrid's own InputTransparent is never changed. Removed at the release
         * (dropHoldShieldFor), on close (closeOverlay), on swap-out, and by the timer. */
        private const int HoldShieldBackstopMs = 1500;   // > HoldCapMs + S11ChatRules.FlashDeferMs: only a lost release reaches it

        private static void addHoldShield(PreloadOp op)
        {
            if (op.holdShield != null)
            {
                return;   // a newer hold of the same stage keeps the one shield; its own release drops it
            }
            try
            {
                int at = op.hostGrid.Children.IndexOf(op.stage);
                if (at < 0)
                {
                    return;
                }
                ContentView shield = new ContentView
                {
                    BackgroundColor = Colors.Transparent,
                    InputTransparent = false,
                    Margin = op.stage.Margin,
                };
                Grid.SetColumn(shield, Grid.GetColumn(op.stage));
                Grid.SetColumnSpan(shield, Grid.GetColumnSpan(op.stage));
                Grid.SetRow(shield, Grid.GetRow(op.stage));
                Grid.SetRowSpan(shield, Grid.GetRowSpan(op.stage));
                shield.HandlerChanged += (s, e) =>
                {
                    try
                    {
                        if (shield.Handler?.PlatformView is Android.Views.View v)
                        {
                            v.Clickable = true;   // takes the tap (as the boot cover in MainActivity)
                            v.Focusable = false;
                            v.ImportantForAccessibility = Android.Views.ImportantForAccessibility.NoHideDescendants;
                        }
                    }
                    catch (Exception)
                    {
                    }
                };
                op.holdShield = shield;
                op.hostGrid.Children.Insert(at, shield);   // UNDER the stage: index `at` pushes the stage one up
                View placed = shield;
                Task.Delay(HoldShieldBackstopMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
                {
                    if (op.holdShield == placed)
                    {
                        Logging.warn("hold shield: backstop removal");
                        dropHoldShield(op);
                    }
                }));
            }
            catch (Exception ex)
            {
                Logging.warn("hold shield failed (" + ex.GetType().Name + ")");
                dropHoldShield(op);
            }
        }

        /** The drop at the release: only for the hold that owns the stage now (S11ChatRules.deferredOwns: with a newer
         *  hold of the same stage the shield stays). Main thread. */
        private static void dropHoldShieldFor(PreloadOp op, int seq)
        {
            if (!S11ChatRules.deferredOwns(seq, op.holdSeq))
            {
                return;
            }
            dropHoldShield(op);
        }

        /** [P1] diagnostic, temporary: the Background of the native WebView as 8 lower-case hex digits (a ColorDrawable);
         *  "none" for null, another drawable or a failed read (S10MediaRules.argbToken). */
        private static string nativeGroundToken(Android.Webkit.WebView? native)
        {
            try
            {
                return groundTokenOf(native?.Background);
            }
            catch (Exception)
            {
                return S10MediaRules.argbToken(null);
            }
        }

        /** [P1] diagnostic, temporary: one drawable → 8 hex digits (a ColorDrawable) or "none". Also read for the parent
         *  ViewGroup of the native WebView (vg=). */
        private static string groundTokenOf(Android.Graphics.Drawables.Drawable? d)
        {
            try
            {
                if (d is Android.Graphics.Drawables.ColorDrawable cd)
                {
                    return S10MediaRules.argbToken(cd.Color.ToArgb());
                }
            }
            catch (Exception)
            {
            }
            return S10MediaRules.argbToken(null);
        }

        /* ————— The hold of a chat present: the default path, the Developer switches, the [P1] probe (Android only) ————— */

        /** The bits of the Developer switches that ACT now (0 = the default: nothing switched off, nothing skipped). Read
         *  one time per hold; with dev mode off the answer is 0, whatever is stored. */
        private static int flashBitsNow()
        {
            try
            {
                bool dev = Microsoft.Maui.Storage.Preferences.Default.Get("devMode", false);
                return S11ChatRules.effectiveFlashBits(dev, dev ? Microsoft.Maui.Storage.Preferences.Default.Get(S11ChatRules.FlashPrefKey, 0) : 0);
            }
            catch (Exception)
            {
                return 0;
            }
        }

        /* The permanent container of an overlay stage (Android). A stage keeps its WrapperView for its whole life, so
         * that a change of InputTransparent never adds or removes it (that would give the WebView a new parent). The
         * container is kept by a CLIP, not by a shadow: with a shadow, each step of a fade makes the wrapper draw the
         * whole subtree in software. The clip is a fixed, very large rectangle and never cuts content. Developer switch
         * (dev mode): Shadow, or None (no container and no change of input; only for a stage with needsInputFlip false).
         * Main thread, before the stage gets its handler. Returns the fixed word for the [P1] present line. */
        private static string applyStageContainer(ContentView stage, bool needsInputFlip)
        {
            int mode = S11ChatRules.ContainerClip;
            try
            {
                bool dev = Microsoft.Maui.Storage.Preferences.Default.Get("devMode", false);
                mode = S11ChatRules.effectiveContainer(dev, dev ? Microsoft.Maui.Storage.Preferences.Default.Get(S11ChatRules.ContainerPrefKey, 0) : 0);
            }
            catch (Exception)
            {
            }
            int pick = S11ChatRules.containerFor(mode, needsInputFlip);
            if (pick == S11ChatRules.ContainerShadow)
            {
                stage.Shadow ??= new Microsoft.Maui.Controls.Shadow { Brush = Brush.Black, Opacity = 0f, Radius = 0, Offset = new Point(0, 0) };
            }
            else if (pick == S11ChatRules.ContainerNone)
            {
                stage.InputTransparent = false;   // input from the start: no container is necessary and the flag never changes (PreloadOp.inputFixed)
            }
            else
            {
                double h = S11ChatRules.ContainerClipHalf;
                stage.Clip ??= new Microsoft.Maui.Controls.Shapes.RectangleGeometry(new Microsoft.Maui.Graphics.Rect(-h, -h, 2 * h, 2 * h));
            }
            return S11ChatRules.containerWord(pick);
        }

        /** The release of a held stage, with the Developer switches applied: the grounds come back and the stage gets
         *  input (unless a close or a swap-out started), each in its own try. A SKIPPED action is not dropped: it runs
         *  FlashDeferMs later, but not when a newer hold of the same stage started meanwhile (that hold owns the grounds
         *  and the input). Then the [P1] and [CDPERF] lines. Main thread. */
        private static void releaseHeld(PreloadOp held, Android.Webkit.WebView? heldView, string nbgPre, int frames, long ms, string why,
            int flash, bool candidate, bool vscSeen, int ackAt, int staleAcks, int seq, S11FlashProbe? probe)
        {
            bool skipGrounds = S11ChatRules.flashOn(flash, S11ChatRules.FlashSkipGrounds);
            bool skipInput = S11ChatRules.flashOn(flash, S11ChatRules.FlashSkipInput);
            if (!skipGrounds)
            {
                // On the default path the grounds wait for the native WebView's own draw (S12GroundWait); the other
                // path and a null view write them at once.
                if (candidate && heldView != null)
                {
                    S12GroundWait.start(held, heldView, seq);
                }
                else
                {
                    try { setHoldGrounds(held, heldView, false); } catch (Exception) { }
                }
            }
            if (!skipInput)
            {
                try { if (!held.closing && !held.swappedOut) { held.stage.InputTransparent = false; } } catch (Exception) { }
                dropHoldShieldFor(held, seq);   // input now: the shield goes with the hold
            }
            if (skipGrounds || skipInput)
            {
                Task.Delay(S11ChatRules.FlashDeferMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
                {
                    if (!S11ChatRules.deferredOwns(seq, held.holdSeq))
                    {
                        P1Perf.line("hold deferred skip=newer");
                        return;
                    }
                    if (skipGrounds)
                    {
                        try { setHoldGrounds(held, heldView, false); } catch (Exception) { }
                    }
                    if (skipInput)
                    {
                        try { if (!held.closing && !held.swappedOut) { held.stage.InputTransparent = false; } } catch (Exception) { }
                        dropHoldShieldFor(held, seq);   // the deferred input: the shield goes with it
                    }
                    P1Perf.line("hold deferred grounds=" + (skipGrounds ? "1" : "0") + " input=" + (skipInput ? "1" : "0"));
                }));
            }
            probe?.released(why, frames, ms, candidate, vscSeen, ackAt, staleAcks, flash);
            if (P1Perf.enabled)
            {
                P1Perf.line("hold release bg=" + (held.target.keepsNativeWebViewTransparent || heldView == null ? "kept" : "set"));
                P1Perf.line("hold nbg pre=" + nbgPre + " post=" + nativeGroundToken(heldView) + " vg=" + groundTokenOf((heldView?.Parent as Android.Views.View)?.Background));
            }
            Logging.info("[CDPERF] chat held frames={0} ms={1} why={2}", frames, ms, why);   // [CDPERF] diagnostic, temporary
        }

        /** After a release on the default path, the grounds come back only when the native chat WebView has DRAWN its
         *  content of now. At the start the wait posts the WebView's visual-state callback (`ready` = Chromium has the DOM
         *  state of now for its NEXT draw) and registers an OnDrawListener on the view's tree. When the callback comes it
         *  invalidates the view; a real DRAW of the tree after `ready`, plus GroundAfterDrawFrames frame callbacks, ends
         *  the wait (S11ChatRules.groundStep). GroundCapMs is the upper limit, on the frame loop AND on a timer. MAIN
         *  THREAD. With a newer hold of the same stage (deferredOwns false) it writes nothing: that hold owns the grounds. */
        private sealed class S12GroundWait
        {
            private readonly PreloadOp op;
            private readonly Android.Webkit.WebView view;
            private readonly int seq;
            private readonly long t0 = System.Diagnostics.Stopwatch.GetTimestamp();
            private int frames = 0;
            private bool ready = false;
            private int drawsAfterReady = 0;
            private int framesAfterDraw = 0;
            private bool ended = false;
            private Android.Views.ViewTreeObserver? vto = null;
            private S11DrawL? drawListener = null;

            private S12GroundWait(PreloadOp op, Android.Webkit.WebView view, int seq)
            {
                this.op = op;
                this.view = view;
                this.seq = seq;
            }

            public static void start(PreloadOp op, Android.Webkit.WebView view, int seq)
            {
                S12GroundWait w = new S12GroundWait(op, view, seq);
                Android.Views.Choreographer? ch = Android.Views.Choreographer.Instance;
                if (ch == null)
                {
                    w.end(S11ChatRules.GroundWhyCap);
                    return;
                }
                try
                {
                    w.vto = view.ViewTreeObserver;
                    w.drawListener = new S11DrawL(w.onDraw);
                    w.vto?.AddOnDrawListener(w.drawListener);
                }
                catch (Exception)
                {
                }
                try
                {
                    view.PostVisualStateCallback(2, new S11Vsc(w.onReady));
                }
                catch (Exception)
                {
                }
                try
                {
                    view.PostDelayed(() => w.end(S11ChatRules.GroundWhyCap), S11ChatRules.GroundCapMs);
                }
                catch (Exception)
                {
                }
                ch.PostFrameCallback(new S11FrameCb(w.onFrame));
            }

            /** The visual-state callback (main thread): the content is ready for the next draw — make that draw happen. */
            private void onReady()
            {
                if (ended || ready)
                {
                    return;
                }
                ready = true;
                drawsAfterReady = 0;
                framesAfterDraw = 0;
                try { view.PostInvalidateOnAnimation(); } catch (Exception) { }
            }

            /** The view tree is about to draw (main thread): counted only after `ready`. */
            private void onDraw()
            {
                if (!ended && ready)
                {
                    drawsAfterReady++;
                }
            }

            private void onFrame(long frameTimeNanos)
            {
                if (ended)
                {
                    return;
                }
                frames++;
                if (ready && drawsAfterReady > 0)
                {
                    framesAfterDraw++;
                }
                long ms = (System.Diagnostics.Stopwatch.GetTimestamp() - t0) * 1000 / System.Diagnostics.Stopwatch.Frequency;
                string why = S11ChatRules.groundStep(ready, drawsAfterReady, framesAfterDraw, ms, S11ChatRules.GroundCapMs);
                if (why.Length > 0)
                {
                    end(why);
                    return;
                }
                Android.Views.Choreographer? ch = Android.Views.Choreographer.Instance;
                if (ch == null)
                {
                    end(S11ChatRules.GroundWhyCap);
                    return;
                }
                ch.PostFrameCallback(new S11FrameCb(onFrame));
            }

            private void end(string why)
            {
                if (ended)
                {
                    return;
                }
                ended = true;
                if (drawListener != null)
                {
                    try { if (vto != null && vto.IsAlive) { vto.RemoveOnDrawListener(drawListener); } } catch (Exception) { }
                    try { Android.Views.ViewTreeObserver? now = view.ViewTreeObserver; if (now != null && now.IsAlive) { now.RemoveOnDrawListener(drawListener); } } catch (Exception) { }
                }
                long ms = (System.Diagnostics.Stopwatch.GetTimestamp() - t0) * 1000 / System.Diagnostics.Stopwatch.Frequency;
                if (!S11ChatRules.deferredOwns(seq, op.holdSeq))
                {
                    P1Perf.line("hold grounds skip=newer");
                    return;
                }
                try { setHoldGrounds(op, view, false); } catch (Exception) { }
                P1Perf.line(S11ChatRules.groundLine(why, frames, ms, ready));
            }
        }

        /** The hold of the default path. At its start it pushes paintAck to the held chat (the shell answers with
         *  ixian:painted) and counts Choreographer frames; it releases AckFrames frame(s) after the answer
         *  (S11ChatRules.holdStep), or at the limit. An ixian:painted before frame AckMinFrames is NOT the answer
         *  (S11ChatRules.ackStep; counted on the release line as stale=). The visual-state callback is posted only to
         *  report vsc=. The push names `window.paintAck`: a shell with no such handler ignores it, and the hold then ends
         *  at the limit. It ends one time; fixed words and integers only. */
        private sealed class S11PaintHold
        {
            private readonly PreloadOp op;
            private readonly int capMs;
            private readonly Action<int, long, string, bool, int, int> onEnd;   // frames, ms, why, vscSeen, ackAt, staleAcks
            private readonly long t0 = System.Diagnostics.Stopwatch.GetTimestamp();
            private int frames = 0;
            private volatile int ackAt = -1;     // the frame count when the answer arrived (-1 = not yet)
            private int staleAcks = 0;           // painted signals before AckMinFrames (not the answer)
            private volatile bool vscSeen = false;
            private bool ended = false;
            private Action? ackHook = null;

            private S11PaintHold(PreloadOp op, int capMs, Action<int, long, string, bool, int, int> onEnd)
            {
                this.op = op;
                this.capMs = capMs;
                this.onEnd = onEnd;
            }

            /** MAIN THREAD. A null WebView ends at once with why=noview (the grounds come back in the same frame). */
            public static void start(PreloadOp op, Android.Webkit.WebView? view, int capMs, Action<int, long, string, bool, int, int> onEnd)
            {
                S11PaintHold h = new S11PaintHold(op, capMs, onEnd);
                if (view == null)
                {
                    h.end("noview");
                    return;
                }
                h.ackHook = h.onAck;
                op.target.holdPaintAck = h.ackHook;
                try
                {
                    Utils.sendUiCommand(op.target, "window.paintAck");
                }
                catch (Exception)
                {
                }
                Android.Views.Choreographer.Instance?.PostFrameCallback(new S11FrameCb(h.onFrame));
                try
                {
                    view.PostVisualStateCallback(1, new S11Vsc(h.onVisualState));
                }
                catch (Exception)
                {
                }
                view.PostDelayed(() => h.end(S11ChatRules.WhyCap), capMs);
            }

            private long elapsedMs()
            {
                return (System.Diagnostics.Stopwatch.GetTimestamp() - t0) * 1000 / System.Diagnostics.Stopwatch.Frequency;
            }

            private void onAck()
            {
                int f = frames;
                if (S11ChatRules.isStaleAck(ended, ackAt, f))
                {
                    staleAcks++;
                }
                ackAt = S11ChatRules.ackStep(ended, ackAt, f);
            }

            private void onVisualState()
            {
                vscSeen = true;
            }

            private void onFrame(long frameTimeNanos)
            {
                if (ended)
                {
                    return;
                }
                frames++;
                int at = ackAt;
                string why = S11ChatRules.holdStep(true, vscSeen, at >= 0, at >= 0 ? frames - at : 0, elapsedMs(), capMs);
                if (why.Length > 0)
                {
                    end(why);
                    return;
                }
                Android.Views.Choreographer.Instance?.PostFrameCallback(new S11FrameCb(onFrame));
            }

            private void end(string why)
            {
                if (ended)
                {
                    return;
                }
                ended = true;
                try
                {
                    if (ackHook != null && ReferenceEquals(op.target.holdPaintAck, ackHook))
                    {
                        op.target.holdPaintAck = null;
                    }
                }
                catch (Exception)
                {
                }
                try
                {
                    onEnd(frames, elapsedMs(), why, vscSeen, ackAt, staleAcks);
                }
                catch (Exception ex)
                {
                    Logging.warn("PaintHold end failed: " + ex.GetType().Name);
                }
            }
        }

        /** [P1] diagnostic, temporary (dev builds only; null otherwise). One "hold frame" line per Choreographer frame,
         *  from the start of the hold to ProbePostFrames frames after the release (60 frames at most): rel= held or
         *  released, od= the draw passes of the window (a listener on the tree of the chat WebView), dirty= the WebView's
         *  isDirty(). No PixelCopy, no read of content. Also the "hold release" line. */
        private sealed class S11FlashProbe
        {
            private readonly Android.Webkit.WebView view;
            private readonly long t0 = System.Diagnostics.Stopwatch.GetTimestamp();
            private bool released_ = false;
            private int frames = 0;
            private int post = 0;
            private int draws = 0;
            private bool done = false;
            private Android.Views.ViewTreeObserver? vto = null;
            private S11DrawL? listener = null;

            private S11FlashProbe(Android.Webkit.WebView view)
            {
                this.view = view;
            }

            public static S11FlashProbe? start(Android.Webkit.WebView? view)
            {
                if (!P1Perf.enabled || view == null)
                {
                    return null;
                }
                S11FlashProbe p = new S11FlashProbe(view);
                try
                {
                    p.vto = view.ViewTreeObserver;
                    p.listener = new S11DrawL(() => { p.draws++; });
                    p.vto?.AddOnDrawListener(p.listener);
                }
                catch (Exception)
                {
                }
                Android.Views.Choreographer.Instance?.PostFrameCallback(new S11FrameCb(p.onFrame));
                return p;
            }

            public void released(string why, int heldFrames, long ms, bool candidate, bool vscSeen, int ackAt, int staleAcks, int flash)
            {
                if (done)
                {
                    return;
                }
                released_ = true;
                P1Perf.line(S11ChatRules.holdReleaseLine(why, heldFrames, ms, candidate, vscSeen, ackAt, staleAcks, flash));
            }

            private void onFrame(long frameTimeNanos)
            {
                if (done)
                {
                    return;
                }
                frames++;
                bool rel = released_;
                if (rel)
                {
                    post++;
                }
                bool dirty = false;
                try { dirty = view.IsDirty; } catch (Exception) { }
                long ms = (System.Diagnostics.Stopwatch.GetTimestamp() - t0) * 1000 / System.Diagnostics.Stopwatch.Frequency;
                P1Perf.line(S11ChatRules.holdFrameLine(frames, ms, rel, draws, dirty));
                if (post >= S11ChatRules.ProbePostFrames || frames >= 60)
                {
                    stop();
                    return;
                }
                Android.Views.Choreographer.Instance?.PostFrameCallback(new S11FrameCb(onFrame));
            }

            // The listener was added to the observer that was read at the start. When that one is dead (it was merged
            // into the window's observer at the attach, or the view got a new parent), the listener is on the view's
            // observer of NOW: remove it there too, each in its own try.
            private void stop()
            {
                done = true;
                if (listener == null)
                {
                    return;
                }
                try
                {
                    if (vto != null && vto.IsAlive)
                    {
                        vto.RemoveOnDrawListener(listener);
                    }
                }
                catch (Exception)
                {
                }
                try
                {
                    Android.Views.ViewTreeObserver? now = view.ViewTreeObserver;
                    if (now != null && now.IsAlive)
                    {
                        now.RemoveOnDrawListener(listener);
                    }
                }
                catch (Exception)
                {
                }
            }
        }

        private sealed class S11FrameCb : Java.Lang.Object, Android.Views.Choreographer.IFrameCallback
        {
            private readonly Action<long> a;
            public S11FrameCb(Action<long> a) { this.a = a; }
            public void DoFrame(long frameTimeNanos) { a(frameTimeNanos); }
        }

        private sealed class S11Vsc : Android.Webkit.WebView.VisualStateCallback
        {
            private readonly Action a;
            public S11Vsc(Action a) { this.a = a; }
            public override void OnComplete(long requestId) { a(); }
        }

        private sealed class S11DrawL : Java.Lang.Object, Android.Views.ViewTreeObserver.IOnDrawListener
        {
            private readonly Action a;
            public S11DrawL(Action a) { this.a = a; }
            public void OnDraw() { a(); }
        }
#endif

        /** Remove the tap shield of the hold (addHoldShield, Android). Idempotent. Every platform compiles it (the close
         *  and swap-out sites are shared code); on the other platforms holdShield is always null. Main thread. */
        private static void dropHoldShield(PreloadOp op)
        {
            View? shield = op.holdShield;
            if (shield == null)
            {
                return;
            }
            try
            {
                op.hostGrid.Children.Remove(shield);
            }
            catch (Exception)
            {
                // A Remove that failed must not leave a Clickable view that takes every tap in that column: the
                // shield is made inert where it is.
                try { shield.InputTransparent = true; shield.IsVisible = false; } catch (Exception) { }
#if ANDROID
                try
                {
                    if (shield.Handler?.PlatformView is Android.Views.View v)
                    {
                        v.Clickable = false;
                        v.Visibility = Android.Views.ViewStates.Gone;
                    }
                }
                catch (Exception) { }
#endif
            }
            op.holdShield = null;   // only after the Remove (or the inert fallback) — the field never forgets a live shield
        }

        /* ————— Chat info rides a chat → chat swap (Android, full screen) ————————————————————————
         * From chat info, a tap that opens another chat keeps chat info visible until the new chat has DRAWN.
         *   ARM    ContactDetails' ixian:openChat: → rideNextChatSwap, in place of popPageAsync (one ride, with timeouts).
         *   KEEP   HomePage.onChat closes every ContactDetails before it opens a chat: the FIRST removePage of the armed
         *          info is skipped (rideKeeps).
         *   COLD   pushSpareChat refuses while a ride is armed (`order`): the new stage must be added LAST, above chat
         *          info. Children are never moved in the grid (that gives the WebView a new parent).
         *   OWN    rideStaged: only the held chat → chat swap with the armed navKey and column < 0 owns the ride.
         *   TAKE   takeRide, at the present: the info becomes the `rider` of the swap (swappedOut, no input).
         *   SETTLE closeDeferredStale → settleRider: the rider closes at once, BEFORE the old chat. On a back in the
         *          hold it gets input again when the top open chat is still below it; else it closes.
         *   DROP   every path that does not reach TAKE closes chat info in the usual way, one time.
         * The close hook of the new chat runs with the rider marked keepThroughHook. The [P1] lines have fixed words.
         * Main thread. */
        private sealed class RideAlong
        {
            public readonly PreloadOp info;
            public readonly string navKey;
            public bool skipUsed = false;
            public PreloadOp? owner = null;

            public RideAlong(PreloadOp info, string navKey)
            {
                this.info = info;
                this.navKey = navKey;
            }
        }

        private static RideAlong? rideAlong = null;   // under preloadLock
        private const int RideTimeoutMs = 2000;          // unowned: onChat never staged a push
        private const int RideOwnedBackstopMs = 5000;    // owned: past the chat push's own 4 s load timeout (HomePage.onChat)
        // a rider whose swap never gave the grounds back is settled after this time
        private const int RideSettleBackstopMs = 3000;

        /** Arm the ride for `info` (a ContactDetails overlay) and for the chat push with the key `navKey`. True = armed:
         *  the caller must NOT close the info (the ride closes it, or falls back to that close). False = the caller
         *  closes it. */
        public static bool rideNextChatSwap(SpixiContentPage info, string navKey)
        {
#if ANDROID
            RideAlong ride;
            lock (preloadLock)
            {
                PreloadOp? op = overlayStack.Find(o => o.target == info);
                int at = op == null ? -1 : overlayStack.IndexOf(op);
                PreloadOp? chatUnder = at > 0 ? overlayStack.GetRange(0, at).FindLast(o => o.target is SingleChatPage && !o.closing) : null;
                // An info with fixed input (inputFixed: no container) is refused: the rider must lose its input in
                // the hold, and a change of input with no container gives its WebView a new parent.
                if (op == null || op.closing || op.swappedOut || op.inputFixed || !op.overlayMode || op.column >= 0 || at != overlayStack.Count - 1
                    || chatUnder == null || chatUnder.swappedOut || chatUnder.column >= 0
                    || modalOverlayOp != null || preloadPending || (activePreload != null && !activePreload.parkOnLoad)
                    || rideAlong != null)
                {
                    P1Perf.line("ride refused");
                    return false;
                }
                ride = new RideAlong(op, navKey);
                rideAlong = ride;
            }
            P1Perf.line("ride armed");
            Task.Delay(RideTimeoutMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() => rideTimedOut(ride, false)));
            Task.Delay(RideOwnedBackstopMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() => rideTimedOut(ride, true)));
            return true;
#else
            return false;
#endif
        }

        /** Drop the ride `only` (null = the one that is armed): chat info closes in the usual way, unless it is already
         *  closing or gone. Idempotent: the slot is taken under the lock, and a ride that was taken is never dropped. */
        private static void dropRide(RideAlong? only, string why)
        {
            RideAlong? r;
            bool open;
            lock (preloadLock)
            {
                r = rideAlong;
                if (r == null || (only != null && r != only))
                {
                    return;
                }
                rideAlong = null;
                open = overlayStack.Contains(r.info) && !r.info.closing;
            }
            P1Perf.line("ride drop why=" + why);
            if (open)
            {
                closeOverlay(r.info, true);   // = popPageAsync on the info (the back-initiated slide-out)
            }
        }

        /** A ride timer fired. The first timeout drops only a ride with NO owner; an owned ride is ended by its owner
         *  (takeRide, rideCancelled), and only the later timer can still drop it (S11ChatRules.rideTimeoutDrops). */
        private static void rideTimedOut(RideAlong ride, bool backstop)
        {
            bool drops;
            lock (preloadLock)
            {
                drops = rideAlong == ride && S11ChatRules.rideTimeoutDrops(ride.owner != null, backstop);
            }
            if (drops)
            {
                dropRide(ride, backstop ? "backstop" : "timeout");
            }
        }

        /** removePage on the armed info, one time (the closeContactDetailsOverlays of HomePage.onChat), or on a rider
         *  while the close hook of the swap runs → kept. */
        private static bool rideKeeps(PreloadOp op)
        {
            if (op.keepThroughHook)
            {
                P1Perf.line("ride keep why=hook");
                return true;
            }
            lock (preloadLock)
            {
                RideAlong? r = rideAlong;
                if (r == null || r.info != op || r.skipUsed || r.owner != null)
                {
                    return false;
                }
                r.skipUsed = true;
            }
            P1Perf.line("ride keep why=chat");
            return true;
        }

        /** A chat push is staging (Android, pushPageLoaded). `qualifies` = it is a held chat → chat swap in the
         *  full-screen layout. It owns the armed ride when it also has the armed navKey; if not, the ride drops. */
        private static void rideStaged(PreloadOp op, bool qualifies)
        {
            RideAlong? r;
            bool own;
            lock (preloadLock)
            {
                r = rideAlong;
                if (r == null)
                {
                    return;
                }
                own = S11ChatRules.rideOwns(qualifies, r.owner != null, op.navKey, r.navKey);
                if (own)
                {
                    r.owner = op;
                }
            }
            if (!own)
            {
                dropRide(r, "path");
            }
        }

        /** The staging of the owner was cancelled (superseded, abandoned): the ride drops. */
        private static void rideCancelled(PreloadOp op)
        {
            RideAlong? r;
            lock (preloadLock)
            {
                r = rideAlong;
                if (r == null || r.owner != op)
                {
                    return;
                }
            }
            dropRide(r, "cancel");
        }

        /** The held swap `op` presents and has deferred `stale` (the old chat): the info of the owned ride becomes its
         *  rider: visible, no input (swappedOut), closed with the old chat by settleRider. Main thread. */
        private static void takeRide(PreloadOp op, List<PreloadOp> stale)
        {
            RideAlong? r;
            bool ok;
            lock (preloadLock)
            {
                r = rideAlong;
                if (r == null || r.owner != op)
                {
                    return;
                }
                rideAlong = null;
                ok = op.deferredStale != null && stale.Count > 0 && overlayStack.Contains(r.info) && !r.info.closing;
            }
            if (!ok)
            {
                bool open;
                lock (preloadLock) { open = overlayStack.Contains(r.info) && !r.info.closing; }
                P1Perf.line("ride drop why=gone");
                if (open)
                {
                    closeOverlay(r.info, true);
                }
                return;
            }
            PreloadOp rider = r.info;
            op.rider = rider;
            op.riderHook = rider;
            rider.swappedOut = true;
            try { rider.stage.InputTransparent = true; } catch (Exception) { }   // a permanent container (an info with fixed input never rides) and no cascade: no new parent
            P1Perf.line("ride take");
            Task.Delay(RideSettleBackstopMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() => settleRider(op, "backstop")));
        }

        /** The end of the rider, one time (held.rider is taken under the lock). The swap completed → close it at once.
         *  The new chat is closing (back in the hold) → give it input again when the top open chat is still below it
         *  (it covers the chat that it describes again); else close it. A rider that is closing or gone is left alone. */
        private static void settleRider(PreloadOp held, string why)
        {
            PreloadOp? rider;
            int fx;
            lock (preloadLock)
            {
                rider = held.rider;
                held.rider = null;
                if (rider == null)
                {
                    return;
                }
                fx = S11ChatRules.riderEffects(held.closing, overlayStack.Contains(rider) && !rider.closing, overlayStack.IndexOf(rider),
                    overlayStack.FindLastIndex(o => o.target is SingleChatPage && !o.closing));
            }
            // The decision AND its effects are the pure rule S11ChatRules.riderEffects; every bit is applied.
            if (S11ChatRules.fxHas(fx, S11ChatRules.RiderFxClearSwapped))
            {
                rider.swappedOut = false;
            }
            if (S11ChatRules.fxHas(fx, S11ChatRules.RiderFxInputLive))
            {
                try { rider.stage.InputTransparent = false; } catch (Exception) { }
            }
            if (S11ChatRules.fxHas(fx, S11ChatRules.RiderFxClearHook))
            {
                held.riderHook = null;
            }
            if (S11ChatRules.fxHas(fx, S11ChatRules.RiderFxClose))
            {
                closeOverlay(rider);   // instant (no slide), together with the old chat
            }
            if (S11ChatRules.fxHas(fx, S11ChatRules.RiderFxInputLive))
            {
                P1Perf.line("ride back why=" + why);
            }
            else
            {
                P1Perf.line("ride closed why=" + why);
            }
        }

        /** Close the old chat(s) that a HELD swap kept visible: one time, when the grounds of the new chat come back
         *  (main thread). If the new chat started to close in the hold (the user went back), the old chat stays: it is
         *  where the user returns to. */
        private static void closeDeferredStale(PreloadOp held)
        {
            // The chat info that rode this swap closes first: the close hook of the old chat (HomePage closes the info
            // panes of a closed chat) then finds no info pane.
            settleRider(held, "deferred");
            List<PreloadOp>? stale = held.deferredStale;
            held.deferredStale = null;
            if (stale == null || stale.Count == 0)
            {
                return;
            }
            if (held.closing)
            {
                // The user left the new chat in the hold: the old chat is where the user returns to. It gets input again
                // and is selected again (the present of the new chat had already selected the new row).
                PreloadOp back = stale[stale.Count - 1];
                // Only when the old chat is still open, is not closing and is the TOP chat (a double back, a tab sweep or
                // a third chat in the hold must not bring it back).
                bool top;
                lock (preloadLock)
                {
                    PreloadOp? topChat = overlayStack.FindLast(o => o.target is SingleChatPage && !o.closing);
                    top = topChat == back && overlayStack.Contains(back);
                }
                if (top && !back.closing)
                {
                    back.swappedOut = false;
                    try { back.stage.InputTransparent = false; } catch (Exception) { }
                    try { back.host.onOverlayPresented(back.target); } catch (Exception ex) { Logging.warn("deferred swap reselect failed: " + ex.GetType().Name); }
                }
                return;
            }
            foreach (PreloadOp s in stale)
            {
                try { closeOverlay(s); } catch (Exception ex) { Logging.warn("deferred swap close failed: " + ex.GetType().Name); }
            }
            P1Perf.line("hold swap closed n=" + stale.Count);
        }

        /** True when the hold took the present over (Android, holdUntilDrawn); false = the usual reveal. A method, not
         *  an `#if` inside the else-if chain, so that every platform parses the same chain. */
        private static bool tryHoldUntilDrawn(PreloadOp op)
        {
#if ANDROID
            if (!op.holdUntilDrawn)
            {
                return false;
            }
            holdStageUntilDrawn(op);
            return true;
#else
            return false;
#endif
        }

        /* Show a stage: SLIDE IN from the trailing edge, hold, or show at once. Presentation only: the view is already
         * attached and painted. A stage with no measured width takes the host's width; with no width at all it is shown
         * at once. ONE reveal for a new present AND for the parked re-present. The slide is NOT awaited: the caller
         * registers the overlay in the stack and lays the host out right after, and back handling, the same-tag sweep
         * and closeTopOverlay read that stack. */
        private static void revealStage(PreloadOp op)
        {
            double slideFrom = 0;
            if (op.slideIn)
            {
                slideFrom = op.stage.Width > 0 ? op.stage.Width
                    : (op.host.Width > 0 ? op.host.Width : 0);
            }
            // A host that animates the COLUMN of this overlay (the desktop info pane) takes the travel; the stage keeps
            // the clock, the curve and the input rules of slideStageIn (Width: fade only; Push: opaque, the travel of
            // the full pane width). Asked only for an op that slides; any failure = the usual slide.
            ColumnMotion colMotion = ColumnMotion.None;
            double colPaneW = 0;
            if (op.slideIn)
            {
                try { colMotion = op.host.overlayColumnMotion(op.target, true, out colPaneW); }
                catch (Exception) { colMotion = ColumnMotion.None; }
            }
            if (colMotion != ColumnMotion.None && colPaneW > 0)
            {
                pinStageWidth(op, colPaneW, colMotion == ColumnMotion.Push);
                op.stage.TranslationX = colMotion == ColumnMotion.Push ? colPaneW : 0;
                op.stage.Opacity = colMotion == ColumnMotion.Push ? 1 : 0;
                _ = slideStageIn(op);
            }
            else if (slideFrom > 0)
            {
                op.stage.TranslationX = slideFrom * SlideTravel;   // a part of the width as travel
                op.stage.Opacity = 0;                              // …and a fade from 0 (slideStageIn ramps it)
                _ = slideStageIn(op);
            }
            else if (tryHoldUntilDrawn(op))
            {
                // Android: shown with transparent grounds; it gets input when the hold ends, never before
            }
            else
            {
                op.stage.Opacity = 1;
                // NO animation on this path: the stage is fully visible in this frame, so it gets input in this
                // frame. Every reveal ends with input (see SlideInputDeadMs). Without this line, an overlay that
                // does not slide could never be tapped.
                op.stage.InputTransparent = false;
            }
        }

        /* The SHORT half of the input block (see SlideInputDeadMs). It runs beside the animation and is never awaited by
         * it. The write is marshalled to the main thread on purpose: this continuation is the one place of the entry path
         * that is not on the UI thread by construction. op.closing is read INSIDE the marshalled body: an exit that
         * started in the wait owns the flags of the stage. */
        private static async Task liftStageInput(PreloadOp op)
        {
            try
            {
                await Task.Delay(SlideInputDeadMs);
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    try { if (!op.closing && !op.swappedOut) { op.stage.InputTransparent = false; } } catch (Exception) { }   // a swapped-out stage (a rider) keeps no input
                });
            }
            catch (Exception) { }
        }

        private static async Task slideStageIn(PreloadOp op)
        {
            var stage = op.stage;
            _ = liftStageInput(op);   // input after about two frames, not at the end of the slide
            try
            {
                await Task.WhenAll(
                    stage.TranslateTo(0, 0, ScreenSlideInMs, ScreenSlideEasing),
                    stage.FadeTo(1, ScreenSlideInMs, ScreenSlideEasing));   // slide and fade, one clock
            }
            catch (Exception ex)
            {
                Logging.warn("Overlay slide-in failed: " + ex);
            }
            finally
            {
                // Do NOT reset a stage that is already sliding OUT. A back press in the open aborts this animation,
                // and MAUI completes the aborted task: a reset here would set TranslationX = 0 in the middle of the
                // exit. The exit path resets the translation itself.
                if (!op.closing)
                {
                    try { stage.TranslationX = 0; stage.Opacity = 1; } catch (Exception) { }   // the fade ends too
                    // The second place that gives the input back (liftStageInput is normally first). It stays
                    // because it runs at the end AND on an abort: after a slide that faults, a timer that starves
                    // or a post that is dropped, the page can still be tapped. `!op.closing`: an op that the exit
                    // aborted is torn down by the exit, which owns its flags.
                    if (!op.swappedOut)   // a stage that became a rider in the slide keeps no input
                    {
                        try { stage.InputTransparent = false; } catch (Exception) { }
                    }
                }
            }
        }

        private static void cancelPreload(PreloadOp op)
        {
            // A staging LOCK is never cancelled: it presents on its own path (ready or timeout), whatever superseded it.
            if (op.modalMode && op.target is LockPage)
            {
                Logging.warn("cancelPreload: a staging lock is not cancelled");
                return;
            }
            if (!op.tryFinish())
            {
                return;
            }
            rideCancelled(op);   // the owner of a ride was cancelled: chat info closes in the usual way
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    op.hostGrid.Children.Remove(op.stage);
                    op.stage.Content = null;
                    op.target.Content = op.targetContent;
                    op.target.Dispose();   // tear down the hidden WebView
                }
                catch (Exception ex)
                {
                    Logging.error("Preload cancel failed: " + ex);
                }
                finally
                {
                    lock (preloadLock)
                    {
                        if (activePreload == op)
                        {
                            activePreload = null;
                        }
                    }
                }
            });
        }

        private void presentPlain(SpixiContentPage target)
        {
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    await Navigation.PushAsync(target, Config.defaultXamarinAnimations);
                }
                catch (Exception ex)
                {
                    Logging.error("Exception while pushing " + target.GetType().Name + ": " + ex.GetType().Name);
                }
            });
        }

        public virtual void reload()
        {
            if (_webView != null)
            {
                pageLoaded = false;
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    if (_webView == null)
                    {
                        return;
                    }
                    if (loadedHtmlFileName != null)
                    {
                        // GENERATE again, not Reload(): the theme of the start is filled into the generated page
                        // (*SL{SpixiThemeName}), so a plain Reload after a change of theme would show the old
                        // theme. The native surface is set again too.
                        applyPageSurfaceColor();
                        _webView.Source = generatePage(loadedHtmlFileName);
                    }
                    else
                    {
                        _webView.Reload();
                    }
                });
            }
        }

        /* The localized document is computed ONE time per (file, version of the SpixiLocalization dictionary), not at
         * every open. Why the cache is safe: EVERY change of the dictionary counts its version up, and a new version
         * makes every cached entry stale. A document that is already live does not change with the dictionary; the
         * shells' own pushes (setTheme, setDevMode, setInsetTop) keep it up to date. Every platform but Android: the file
         * ll_<name> is written again only when its version differs; a new process starts empty, so the first open of
         * each page writes it. */
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (int version, string html)> localizedHtmlCache = new();
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, int> localizedFileVersion = new();

        public WebViewSource generatePage(string html_file_name)
        {
            // A diagnostic: a document that is generated while the *SL{SpixiThemeName} value differs from the live theme
            // starts in the wrong theme. Logged only then, fixed words only.
            try
            {
                string baked = S16FixRules.themeWord(SpixiLocalization.getLocalizedString("SpixiThemeName"));
                string live = S16FixRules.themeWord(ThemeManager.getResolvedAppearanceName());
                if (S16FixRules.genStale(baked, live))
                {
                    Logging.info("[THEME] gen-stale baked=" + baked + " live=" + live);
                }
            }
            catch (Exception)
            {
            }
            int version = SpixiLocalization.getDictionaryVersion();
            if (OperatingSystem.IsAndroid())
            {
                var source = new HtmlWebViewSource();
                source.BaseUrl = SPlatformUtils.getAssetsBaseUrl() + "html/";
                if (localizedHtmlCache.TryGetValue(html_file_name, out var cached) && cached.version == version)
                {
                    source.Html = cached.html;
                    return source;
                }
                Stream stream = SPlatformUtils.getAsset(Path.Combine("html", html_file_name));
                string html = SpixiLocalization.localizeHtml(stream);
                stream.Close();
                stream.Dispose();
                // Store only if the dictionary did not change in the compute. Two threads can come here for the
                // same file across a change of version; with this test the slow one does not write its older
                // document over the newer one. This saves a compute at the next open: the reader's test of the
                // version already refuses a stale entry. The `html` of this call goes to THIS WebView in both cases.
                if (SpixiLocalization.getDictionaryVersion() == version)
                {
                    localizedHtmlCache[html_file_name] = (version, html);
                }
                source.Html = html;
                return source;
            }
            else
            {
                string assets_file_path = Path.Combine(SPlatformUtils.getAssetsPath(), "html", html_file_name);
                string localized_file_path = Path.Combine(SPlatformUtils.getHtmlPath(), "ll_" + html_file_name);
                bool fresh = localizedFileVersion.TryGetValue(html_file_name, out int written) && written == version && File.Exists(localized_file_path);
                if (!fresh)
                {
                    /* A file counts as fresh only when this process wrote it at this version of the dictionary, not
                     * because it exists: when the source is missing, localizeHtml writes nothing, and a ll_ file of a
                     * build before can still be in the user's html folder. The log tells the two cases apart (a stale
                     * file, no file). DEGRADE, NEVER THROW: generatePage runs on the UI thread in page constructors
                     * (LaunchPage's too), and a throw here would stop the app from starting. Every fallback is in a try. */
                    bool wrote = SpixiLocalization.localizeHtml(assets_file_path, localized_file_path);
                    if (wrote && SpixiLocalization.getDictionaryVersion() == version)
                    {
                        localizedFileVersion[html_file_name] = version;   // only a document that still matches the LIVE dictionary is fresh
                    }
                    else if (!wrote)
                    {
                        // Never let a failed write leave a previous verdict standing.
                        localizedFileVersion.TryRemove(html_file_name, out _);
                        bool stalePresent = false;
                        try { stalePresent = File.Exists(localized_file_path); } catch (Exception) { }
                        Logging.error("generatePage: localization DID NOT WRITE " + html_file_name
                            + " — the source is missing or unwritable. "
                            + (stalePresent
                                ? "A ll_ file from a PREVIOUS BUILD is present at that path and would be served STALE; it will not be trusted."
                                : "No ll_ file exists at that path at all; a URL source would be ERR_FILE_NOT_FOUND.")
                            + " The html assets were most likely not staged next to the executable — build/run through Visual Studio (F5 / Deploy) rather than `dotnet build`."
                            + " Entering the fallback ladder; the NEXT generatePage line says which rung actually served.");
                        WebViewSource? fallback = generateFallbackPage(html_file_name, assets_file_path, stalePresent);   // null = serve the URL below (step 2 of the ladder)
                        if (fallback != null)
                        {
                            return fallback;
                        }
                    }
                }
                return new UrlWebViewSource
                {
                    Url = SPlatformUtils.getHtmlBaseUrl() + "ll_" + html_file_name
                };
            }
        }

        /* The fallback ladder for a page whose localized file could not be written. Degrade, never throw.
         *  1. Localize the asset as a stream into an HtmlWebViewSource (no disk write), with BaseUrl = getHtmlBaseUrl().
         *     On Windows this works when the source is present and the TARGET folder cannot be written; when the source
         *     itself is missing it throws, and the ladder goes on. It is not verified that WebView2 loads css and js
         *     from a BaseUrl that is a plain file path; the markup and the text show in any case.
         *  2. If a ll_ file of a build before is there, return null: the caller serves that URL (stale, and logged so).
         *  3. Else a small built-in error page that names the missing file. It has no theme and no localization on
         *     purpose: both come through the substitution that failed.
         * The return type is nullable because of step 2: null means "serve the URL". */
        private static WebViewSource? generateFallbackPage(string html_file_name, string assets_file_path, bool stalePresent)
        {
            try
            {
                Stream stream = SPlatformUtils.getAsset(Path.Combine("html", html_file_name));
                if (stream != null)
                {
                    string html;
                    try
                    {
                        html = SpixiLocalization.localizeHtml(stream);
                    }
                    finally
                    {
                        try { stream.Close(); stream.Dispose(); } catch (Exception) { }
                    }
                    if (html != null && html.Length > 0)
                    {
                        Logging.info("generatePage: served " + html_file_name + " from the in-memory stream fallback (no ll_ file was written).");
                        return new HtmlWebViewSource
                        {
                            Html = html,
                            BaseUrl = SPlatformUtils.getHtmlBaseUrl()   // for the subresources (see step 1 above)
                        };
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.error("generatePage: the stream fallback for " + html_file_name + " also failed: " + ex.GetType().Name);
            }
            if (stalePresent)
            {
                // 2: stale is better than nothing; the caller's URL source still renders.
                Logging.error("generatePage: falling back to the PREVIOUS BUILD's ll_" + html_file_name + " — it may be out of date.");
                return null;
            }
            // 3: a page that explains itself. Every step names itself in the log.
            Logging.error("generatePage: serving the BUILT-IN error page for " + html_file_name
                + " — the stream fallback did not produce a document and no ll_ file exists to fall back on.");
            string safe_name = System.Net.WebUtility.HtmlEncode(html_file_name ?? "");
            string safe_path = System.Net.WebUtility.HtmlEncode(assets_file_path ?? "");
            return new HtmlWebViewSource
            {
                Html = "<!DOCTYPE html><html><head><meta charset=\"utf-8\">"
                    + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
                    + "<style>html,body{margin:0;padding:24px;background:#6b6b6b;color:#ffffff;"
                    + "font-family:system-ui,-apple-system,'Segoe UI',sans-serif;font-size:15px;line-height:1.5}"
                    + "h1{font-size:19px;margin:0 0 12px 0}code{word-break:break-all;font-size:13px}</style>"
                    + "</head><body><h1>This screen could not be prepared</h1>"
                    + "<p>Spixi could not build <code>" + safe_name + "</code>.</p>"
                    + "<p>Expected source file:<br><code>" + safe_path + "</code></p>"
                    + "<p>The html assets were not staged next to the application. Build and run through "
                    + "Visual Studio (F5 / Deploy) rather than <code>dotnet build</code>, then restart Spixi.</p>"
                    + "</body></html>"
            };
        }


        public virtual void recalculateLayout()
        {

        }

        /* `nativeConfirm` = the call comes from SConfirm (the native question before a destructive action). With the switch
         * NativeConfirm on, every OTHER alert is dropped while a confirm is on the screen (it answers false, with one
         * fixed log line), and it is counted while it is up, so that SConfirm does not open over it. */
        public Task<bool> displaySpixiAlert(string title, string message, string ok, string cancel, bool nativeConfirm = false)
        {
            try
            {
                var tcs = new TaskCompletionSource<bool>();
                MainThread.BeginInvokeOnMainThread(async () =>
                {
                    long counted = 0;
                    try
                    {
                        if (!nativeConfirm && SpixiFlags.NativeConfirm)
                        {
                            counted = SConfirm.tryNoteAlertOpened();   // the drop test and the count in one step
                            if (counted == 0)
                            {
                                Logging.warn("[CONFIRM] an alert was dropped while a confirm is up");
                                tcs.TrySetResult(false);
                                return;
                            }
                        }
                        // Through the ROOT page: an overlay page is not in the navigation tree, and DisplayAlert on
                        // a page that is not attached is lost.
                        Page alertHost = (Application.Current?.MainPage) ?? (Page)this;
                        var result = await alertHost.DisplayAlert(title, message, ok, cancel);
                        tcs.TrySetResult(result);
                    }
                    catch (Exception ex)
                    {
                        Logging.error("Exception occured in displaySpixiAlert: " + ex);
                        tcs.TrySetException(ex);
                    }
                    finally
                    {
                        if (counted != 0) SConfirm.noteAlertClosed(counted);
                    }
                });
                return tcs.Task;
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in displaySpixiAlert: " + e);
            }
            return null;
        }

        public Task displaySpixiAlert(string title, string message, string cancel)
        {
            try
            {
                var tcs = new TaskCompletionSource<Task>();
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    try
                    {
                        // Dropped while a native confirm is up, and counted while it is up (see the overload that
                        // returns Task<bool>). The count ends when the alert's own task ends.
                        long counted = SpixiFlags.NativeConfirm ? SConfirm.tryNoteAlertOpened() : 0;   // one step
                        if (SpixiFlags.NativeConfirm && counted == 0)
                        {
                            Logging.warn("[CONFIRM] an alert was dropped while a confirm is up");
                            tcs.TrySetResult(Task.CompletedTask);
                            return;
                        }
                        Task result;
                        try
                        {
                            // Through the ROOT page (see the other overload). Resolved inside the try, so that a throw
                            // here never leaves the count up.
                            Page alertHost = (Application.Current?.MainPage) ?? (Page)this;
                            result = alertHost.DisplayAlert(title, message, cancel);
                        }
                        catch (Exception)
                        {
                            if (counted != 0) SConfirm.noteAlertClosed(counted);   // a synchronous throw never leaves the count up
                            throw;
                        }
                        if (counted != 0)
                        {
                            long token = counted;
                            if (result == null)
                            {
                                SConfirm.noteAlertClosed(token);   // no task, nothing to wait for
                            }
                            else
                            {
                                result.ContinueWith((_) => SConfirm.noteAlertClosed(token), TaskScheduler.Default);
                            }
                        }
                        tcs.TrySetResult(result);
                    }
                    catch (Exception ex)
                    {
                        Logging.error("Exception occured in displaySpixiAlert: " + ex);
                        tcs.TrySetException(ex);
                    }
                });
                return tcs.Task;
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in displaySpixiAlert: " + e);
            }
            return null;
        }

        public void onAppAccept(Address sender_address, string session_id)
        {
            byte[] b_session_id = Crypto.stringToHash(session_id);
            if (VoIPManager.hasSession(b_session_id))
            {
                // A page that gets no call state cannot ANSWER a call either (see acceptsCallPushes).
                if (!acceptsCallPushes)
                {
                    Logging.warn("Ignoring a call-accept verb from a surface that receives no call state.");
                    return;
                }
                VoIPManager.acceptCall(b_session_id);
                return;
            }
            MiniAppPage app_page = Node.MiniAppManager.acceptAppRequest(sender_address, b_session_id);
            if (app_page != null)
            {
                hostNav.PushAsync(app_page, Config.defaultXamarinAnimations);   // hostNav: also from an overlay page
            }// TODO else error?
        }

        public void onAppReject(Address sender_address, string session_id)
        {
            byte[] b_session_id = Crypto.stringToHash(session_id);
            if (VoIPManager.hasSession(b_session_id))
            {
                // A page that gets no call state cannot REJECT a call either (see acceptsCallPushes).
                if (!acceptsCallPushes)
                {
                    Logging.warn("Ignoring a call-reject verb from a surface that receives no call state.");
                    return;
                }
                VoIPManager.rejectCall(b_session_id);
                return;
            }
            Node.MiniAppManager.rejectAppRequest(sender_address, b_session_id);
        }

        public virtual void updateScreen()
        {
            if (UIHelpers.refreshAppRequests)
            {
                // refreshAppRequests is a GLOBAL flag that is used one time. Clear it FIRST, then assert the call
                // state on the one native call surface.
                UIHelpers.refreshAppRequests = false;
                broadcastCallState();
            }
        }

        public virtual void onResume()
        {

        }

        protected override void OnAppearing()
        {
            base.OnAppearing();
#if IOS
            attachKeyboardInsetObserver();   // only the shells of KEYBOARD_INSET_SHELLS; nothing elsewhere
#endif
#if ANDROID
            // To come BACK to a page does not navigate its WebView, so the chrome pass does not run by itself. Run
            // the WHOLE pass, not only the strip of the system bars: the page's padding and the shell's insets can
            // be stale too.
            applyPlatformPageChrome();
#endif
            UIHelpers.refreshAppRequests = true;
            updateScreen();
        }

        protected override void OnDisappearing()
        {
            base.OnDisappearing();

            Dispose();
        }

        protected bool onNavigatingGlobal(string url)
        {
            if (url.StartsWith("ixian:appAccept:"))
            {
                var split = url.Split(':');
                onAppAccept(new Address(split[2]), split[3]);
            }
            else if (url.StartsWith("ixian:appReject:"))
            {
                var split = url.Split(':');
                onAppReject(new Address(split[2]), split[3]);
            }
            else if (url.Equals("ixian:painted", StringComparison.Ordinal))
            {
                // The present signal, taken from EVERY page. The whole word, no argument, no data. Only for a
                // page with generated content: a mini-app WebView is a third-party document.
                if (hasGeneratedContent)
                {
                    onPaintedSignal();
                }
            }
            else if (url.StartsWith("ixian:moment:", StringComparison.Ordinal))
            {
                /* The ask of a Moment sheet (ixian:moment:<id>[:<arg>]) and the note of the home card (ixian:moment:card),
                 * with the switch S17Moments. Only the pages that host a moment, never a mini-app WebView
                 * (hasGeneratedContent). SMoments tests the exact grammar (S17MomentRules.parseAsk) before it reads more;
                 * from App details it admits ONLY `app:<the page's own app id>`. */
                if (hasGeneratedContent && (this is HomePage || this is SingleChatPage || this is SettingsPage || this is ContactDetails || this is AppDetailsPage))
                {
                    SMoments.handleVerb(this, url);
                }
            }
            else if (url.StartsWith("ixian:cdping:", StringComparison.Ordinal))
            {
                /* [CDPERF] diagnostic, temporary: the time of one round trip over the bridge. The shell sends its own
                 * performance.now() as an integer; this sends it back through the usual push path, and the shell measures
                 * the loop. ASCII digits only, at most 16. Only for a page with generated content (a mini-app document has
                 * no `cdpong` function). No state, no data, no effect on a page. */
                string token = url.Substring("ixian:cdping:".Length);
                if (hasGeneratedContent && token.Length > 0 && token.Length <= 16 && token.All(c => c >= '0' && c <= '9'))
                {
                    Utils.sendUiCommand(this, "cdpong", token);
                }
            }
            else if (url.StartsWith("ixian:copytext:", StringComparison.Ordinal))
            {
                /* The NATIVE copy. The shell sends ixian:copytext:<token>:<base64url UTF-8> (bridge.copy in
                 * src/bridge/native.js); this writes the text to the system clipboard and answers
                 * nativeCopyResult(token, "1"|"0"), so that the shell shows the NATIVE result. The rules:
                 *   · WRITE ONLY: nothing reads the clipboard back. The text is never logged (a failure logs the exception
                 *     TYPE only).
                 *   · Fully tested first: the token (at most 16 ASCII digits), the payload (base64url that decodes to strict
                 *     UTF-8) and the length of the decoded text (at most NATIVE_COPY_MAX chars).
                 *   · Refused for a mini-app WebView (!hasGeneratedContent), and while the app is NOT in the foreground.
                 *   · At most ONE accepted write per COPY_MIN_INTERVAL_MS in the whole process. */
                if (!hasGeneratedContent)
                {
                    return true;
                }
                string rest = url.Substring("ixian:copytext:".Length);
                int colon = rest.IndexOf(':');
                string token = colon > 0 ? rest.Substring(0, colon) : "";
                string payload = colon > 0 ? rest.Substring(colon + 1) : "";
                if (token.Length == 0 || token.Length > 16 || !token.All(c => c >= '0' && c <= '9'))
                {
                    return true;
                }
                string? text = decodeCopyPayload(payload);
                if (string.IsNullOrEmpty(text) || !App.isInForeground)
                {
                    Utils.sendUiCommand(this, "nativeCopyResult", token, "0");
                    return true;
                }
                if (!tryTakeCopySlot(text, out bool sameAsLast))
                {
                    // A double tap on ONE Copy is refused by the rate limit, but its text IS on the clipboard: answer
                    // "1" for the SAME text and "0" for another text inside the window.
                    Utils.sendUiCommand(this, "nativeCopyResult", token, sameAsLast ? "1" : "0");
                    return true;
                }
                string copyNow = text;   // non-null here (the IsNullOrEmpty refusal above); a captured `string?` would lose that in the lambda
                MainThread.BeginInvokeOnMainThread(async () =>
                {
                    bool ok = false;
                    try
                    {
                        await Microsoft.Maui.ApplicationModel.DataTransfer.Clipboard.Default.SetTextAsync(copyNow);
                        ok = true;
                        recordCopied(copyNow);   // only a write that SUCCEEDED can vouch for a double tap
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("Native copy failed: " + ex.GetType().Name);
                    }
                    Utils.sendUiCommand(this, "nativeCopyResult", token, ok ? "1" : "0");
                });
            }
            else if (url.StartsWith("ixian:haptic:", StringComparison.Ordinal))
            {
                /* ixian:haptic:<click|long|success> → a system haptic, from every page. The kind is an EXACT word
                 * (S9FixRules.hapticKind; an unknown word is ignored); the word has no other data and gets no answer.
                 * Refused for a mini-app WebView (!hasGeneratedContent) and while the app is not in the foreground. Android:
                 * the decor view's own performHapticFeedback (it follows the user's "touch feedback" setting), with a
                 * fallback to the Vibrator when the view refuses. iOS: MAUI HapticFeedback. Windows and Mac: nothing.
                 * success = a click. Never throws. */
                if (hasGeneratedContent && App.isInForeground)
                {
                    string hapticArg = url.Substring("ixian:haptic:".Length);
                    performHaptic(S9FixRules.hapticKind(hapticArg), S10MediaRules.hapticWord(hapticArg));   // the exact word too (for the probe and the heavy click)
                }
            }
            else if (url.StartsWith("ixian:hangUp:"))
            {
                // The same gate as onAppReject: a page that gets no call state (a mini-app WebView) cannot end a call
                // either.
                if (!acceptsCallPushes)
                {
                    Logging.warn("Ignoring a hang-up verb from a surface that receives no call state.");
                    return true;
                }
                string session_id = url.Substring("ixian:hangUp:".Length);
                VoIPManager.hangupCall(Crypto.stringToHash(session_id));
            }
            else
            {
                return false;
            }
            return true;
        }

        /** The platform half of ixian:haptic (main thread: the handler of the word runs there). `word` = the exact word
         *  (S10MediaRules.hapticWord: click, long or success) or null. */
        private static void performHaptic(S9FixRules.Haptic kind, string? word)
        {
            if (kind == S9FixRules.Haptic.None || word == null)
            {
                return;
            }
            try
            {
#if ANDROID
                performHapticAndroid(kind, word);
#elif IOS
                Microsoft.Maui.Devices.HapticFeedback.Default.Perform(kind == S9FixRules.Haptic.LongPress
                    ? Microsoft.Maui.Devices.HapticFeedbackType.LongPress
                    : Microsoft.Maui.Devices.HapticFeedbackType.Click);
#endif
            }
            catch (Exception)
            {
                // a device without haptics, or a platform refusal — the tap itself already happened
            }
        }

#if ANDROID
        /* The decor view's performHapticFeedback returns false when the device or the view refuses it. The fallback
         * comes ONLY then, and only while the user's "touch feedback" setting is not OFF (hfe = 0 → nothing; -1 =
         * unknown): the Vibrator plays the PREDEFINED click (long and success = the heavy click), API 29+ only
         * (S10MediaRules.hapticFallback). It needs android.permission.VIBRATE. Never FLAG_IGNORE_GLOBAL_SETTING. */
        private static void performHapticAndroid(S9FixRules.Haptic kind, string word)
        {
            Android.App.Activity? act = Microsoft.Maui.ApplicationModel.Platform.CurrentActivity;
            bool ok = act?.Window?.DecorView?.PerformHapticFeedback(kind == S9FixRules.Haptic.LongPress
                ? global::Android.Views.FeedbackConstants.LongPress
                : global::Android.Views.FeedbackConstants.ContextClick) == true;
            int hfe = -1;
            try
            {
                hfe = Android.Provider.Settings.System.GetInt(act?.ContentResolver, "haptic_feedback_enabled", -1);
            }
            catch (Exception)
            {
                hfe = -1;
            }
            int sdk = (int)Android.OS.Build.VERSION.SdkInt;
            if (P1Perf.enabled)
            {
                // [P1] diagnostic, temporary: fixed words and integers only
                P1Perf.line("haptic k=" + word + " ok=" + (ok ? "1" : "0") + " hfe=" + hfe.ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + " sdk=" + sdk.ToString(System.Globalization.CultureInfo.InvariantCulture));
            }
            if (!S10MediaRules.hapticFallback(ok, hfe, sdk) || !OperatingSystem.IsAndroidVersionAtLeast(29))
            {
                return;
            }
            Android.Content.Context ctx = Spixi.SPlatformUtils.appContext();   // the ONE context helper (a throw goes to the caller's catch)
            Android.OS.Vibrator? vib = null;
            if (OperatingSystem.IsAndroidVersionAtLeast(31))
            {
                Android.OS.VibratorManager? vm = ctx.GetSystemService(Android.Content.Context.VibratorManagerService) as Android.OS.VibratorManager;
                vib = vm?.DefaultVibrator;
            }
            else
            {
#pragma warning disable CA1422 // VibratorService is obsolete from API 31 — this branch runs below 31 only
                vib = ctx.GetSystemService(Android.Content.Context.VibratorService) as Android.OS.Vibrator;
#pragma warning restore CA1422
            }
            if (vib == null || !vib.HasVibrator)
            {
                return;
            }
            Android.OS.VibrationEffect effect = Android.OS.VibrationEffect.CreatePredefined(S10MediaRules.hapticHeavy(word)
                ? Android.OS.VibrationEffect.EffectHeavyClick
                : Android.OS.VibrationEffect.EffectClick);
            if (OperatingSystem.IsAndroidVersionAtLeast(33))
            {
                // API 33+: marked as TOUCH feedback (the system applies the intensity and the setting of touch feedback)
                vib.Vibrate(effect, Android.OS.VibrationAttributes.CreateForUsage((int)Android.OS.VibrationAttributesUsageType.Touch));   // CreateForUsage takes an INT in the net10.0-android binding; the enum value is USAGE_TOUCH, and the int constant UsageTouch is [Obsolete(error)]
            }
            else
            {
                vib.Vibrate(effect);
            }
        }
#endif

        /// <summary>The limit of one native copy (chars). The same value as NATIVE_COPY_MAX in native.js.</summary>
        public const int NATIVE_COPY_MAX = 64000;

        /// <summary>The minimum time between two ACCEPTED native copies, in the whole process. A request inside it is
        /// refused; when its text is the text that the last copy wrote with success (a double tap on one Copy), the
        /// answer is still "1" (see tryTakeCopySlot).</summary>
        public const int COPY_MIN_INTERVAL_MS = 750;
        private static long lastCopyTicks = 0;
        /* A SHA-256 of the last text that a native copy WROTE (set only after SetTextAsync succeeded, cleared when a new
         * slot is taken). The plain text is never kept and never logged. */
        private static string? lastCopiedHash = null;
        private static readonly object copySlotLock = new object();

        private static string copyHash(string text)
        {
            return Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(text)));
        }

        /// <summary>True (and the slot is taken) when no native copy was accepted in the last COPY_MIN_INTERVAL_MS.
        /// Environment.TickCount64 is monotonic: a change of the wall clock cannot open the slot. On a refusal,
        /// <paramref name="sameAsLast"/> says whether the text equals the last text that was WRITTEN with success (a
        /// write that failed or still runs vouches for nothing).</summary>
        private static bool tryTakeCopySlot(string text, out bool sameAsLast)
        {
            lock (copySlotLock)
            {
                long now = Environment.TickCount64;
                if (lastCopyTicks != 0 && now - lastCopyTicks < COPY_MIN_INTERVAL_MS)
                {
                    sameAsLast = lastCopiedHash != null && string.Equals(copyHash(text), lastCopiedHash, StringComparison.Ordinal);
                    return false;
                }
                lastCopyTicks = now;
                lastCopiedHash = null;
                sameAsLast = false;
                return true;
            }
        }

        /// <summary>The write succeeded: remember its hash for the answer to a double tap.</summary>
        private static void recordCopied(string text)
        {
            lock (copySlotLock)
            {
                lastCopiedHash = copyHash(text);
            }
        }

        /// <summary>
        /// base64url (RFC 4648 §5, padding optional) → UTF-8 text, or null when the payload is empty, over the limit,
        /// not base64url or not UTF-8. The test of the alphabet runs BEFORE any decode, so a bad payload costs nothing
        /// and throws nothing.
        /// </summary>
        public static string? decodeCopyPayload(string payload)
        {
            if (string.IsNullOrEmpty(payload) || payload.Length > NATIVE_COPY_MAX * 4 + 4)   // 64 000 UTF-16 units ≤ 192 000 UTF-8 bytes ≤ 256 000 base64 chars
            {
                return null;
            }
            foreach (char c in payload)
            {
                bool ok = (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-' || c == '_' || c == '=';
                if (!ok)
                {
                    return null;
                }
            }
            string b64 = payload.TrimEnd('=').Replace('-', '+').Replace('_', '/');
            switch (b64.Length % 4)
            {
                case 1: return null;
                case 2: b64 += "=="; break;
                case 3: b64 += "="; break;
            }
            try
            {
                byte[] bytes = Convert.FromBase64String(b64);
                string text = new System.Text.UTF8Encoding(false, true).GetString(bytes);
                if (text.Length == 0 || text.Length > NATIVE_COPY_MAX)
                {
                    return null;
                }
                return text;
            }
            catch (Exception)
            {
                return null;
            }
        }

#if IOS
        /* The NATIVE keyboard signal (iOS). A shell lifts its composer above the soft keyboard with a CSS inset
         * (--kb-inset). UIKeyboardWillChangeFrame and WillHide always have the settled END frame, so the exact overlap
         * is pushed into the shell (window.__setKbInset; the push is guarded, so it does nothing where that is not
         * defined). chat.html, index.html and intro.html keep their own visualViewport code as a second source; call.html
         * has this signal only. Only the shells of KEYBOARD_INSET_SHELLS get it; MiniAppPage never sets
         * loadedHtmlFileName, so third-party content is out by construction. */
        private NSObject? kbChangeObserver = null;
        private NSObject? kbHideObserver = null;
        private IDisposable? kbScrollPin = null;   // the contentOffset pin while the keyboard is up

        /* When the keyboard comes, WKWebView PANS its scroll view to show the focused composer, although the layout of
         * the chat shell keeps everything in the viewport (a fixed flex column, overflow hidden, inner scrollers only):
         * on this page a document offset of 0 is the only correct state, and no lever inside the page can stop the pan.
         * So, while the keyboard is up, KVO on contentOffset sets every pan back to zero at the moment it is written (the
         * reset fires KVO again with (0,0), which passes the test: no recursion). chat.html only. */
        private void pinKeyboardScroll()
        {
            if (kbScrollPin != null)
                return;
            try
            {
                var wk = _webView?.Handler?.PlatformView as WebKit.WKWebView;
                var sv = wk?.ScrollView;
                if (sv == null)
                    return;
                kbScrollPin = sv.AddObserver("contentOffset", NSKeyValueObservingOptions.New, _ =>
                {
                    try
                    {
                        if (sv.ContentOffset.Y != 0 || sv.ContentOffset.X != 0)
                            sv.SetContentOffset(CoreGraphics.CGPoint.Empty, false);
                    }
                    catch { }
                });
            }
            catch { }
        }

        private void unpinKeyboardScroll()
        {
            try { kbScrollPin?.Dispose(); } catch { }
            kbScrollPin = null;
        }

        /// <summary>
        /// The shells that read --kb-inset. An ALLOW-LIST, not "every page": a page that does not use the inset gains
        /// nothing from the signal, and each entry is one more document for which the observer must be correct.
        /// </summary>
        private static readonly string[] KEYBOARD_INSET_SHELLS = { "chat.html", "index.html", "intro.html", "call.html" };   // call.html: the field of "decline with a message"

        protected void attachKeyboardInsetObserver()   // protected: CallPage (a stage in place, no OnAppearing) attaches it itself
        {
            if (kbChangeObserver != null)
                return;
            if (Array.IndexOf(KEYBOARD_INSET_SHELLS, loadedHtmlFileName) < 0)
                return;
            kbChangeObserver = UIKeyboard.Notifications.ObserveWillChangeFrame((sender, e) =>
            {
                try
                {
                    // The end frame is in screen coordinates; a keyboard that is gone is at or below the bottom
                    // edge of the screen → overlap 0. Points are CSS px in the WebView, so the value goes to the
                    // shell with no conversion.
                    var screen = UIScreen.MainScreen.Bounds;
                    // A floating or split keyboard of an iPad gives a NARROWER frame in the middle of the screen:
                    // the bottom-overlap rule would compute a wrong inset. A docked keyboard has the full width:
                    // push only for that one. For the other, a shell with its own visualViewport code sets the
                    // inset itself; call.html gets no inset.
                    if (e.FrameEnd.Width < screen.Width)
                        return;
                    double overlap = Math.Max(0, (double)(screen.Height - e.FrameEnd.Y));
                    // Pin BEFORE the push of the inset: WillChangeFrame comes before WebKit's pan, so the pin is
                    // active when the first wrong offset is written. The pin is for the chat ONLY: the other
                    // shells of the allow-list must not get a clamp of contentOffset.
                    if (loadedHtmlFileName == "chat.html")
                    {
                        if (overlap > 0)
                            pinKeyboardScroll();
                        else
                            unpinKeyboardScroll();
                    }
                    sendMessage("window.__setKbInset && window.__setKbInset(" + (int)overlap + ")");
                }
                catch { }
            });
            kbHideObserver = UIKeyboard.Notifications.ObserveWillHide((sender, e) =>
            {
                unpinKeyboardScroll();   // the keyboard leaves: release the pin
                try { sendMessage("window.__setKbInset && window.__setKbInset(0)"); } catch { }
            });
        }

        private void detachKeyboardInsetObserver()
        {
            unpinKeyboardScroll();
            try { kbChangeObserver?.Dispose(); } catch { }
            try { kbHideObserver?.Dispose(); } catch { }
            kbChangeObserver = null;
            kbHideObserver = null;
        }
#endif

        /* True when the teardown of Dispose() really ran: the page is gone. Dispose() is also called from OnDisappearing,
         * which comes when a page is only COVERED; while the page is still on the navigation stack or on the ModalStack
         * the guard in Dispose() passes over it and the flag stays false. So a reader can take the flag as "this page is
         * dead": popPageAsync returns early for such a page (a plain PopAsync there would pop the screen of another
         * page), and a page drops its deferred work. If the stack test itself throws, the flag stays false: the teardown
         * is in the same try, so nothing was released. */
        private volatile bool disposed = false;

        /* Read-only for subclasses. A page that defers work to a LATER dispatcher turn must ask whether it is still
         * alive when that turn comes: the abandoned branch of presentPreload can dispose the page in between. */
        protected bool isDisposed { get { return disposed; } }

        /* [MEMDIAG] diagnostic, temporary: the app's own count of the pages that hold a WebView (memHeld), to compare
         * with the "WebViews:" number of `adb shell dumpsys meminfo`. `skipped` counts the Dispose() calls that the
         * on-stack guard passed over. */
        private static int memHeld = 0;
        private static int memLoaded = 0;
        private static int memReleased = 0;
        private static int memSkipped = 0;
        private bool memCounted = false;

        public void Dispose()
        {
            Dispose(false);
        }


        /** `force`: tear down even while the page is still on a stack (CallPage's refuse-to-pop branch only). */
        public void Dispose(bool force)
        {
            try
            {
                /* OnDisappearing calls Dispose() when a page is only COVERED, so the teardown runs only for a page that is
                 * on no stack: not the navigation stack and not the ModalStack (a modal page under another modal page
                 * keeps its WebView). MAUI removes a popped modal page from the ModalStack BEFORE it sends Disappearing, so
                 * a modal page that was really popped is disposed here. */
                if (force || (!Navigation.NavigationStack.Contains(this) && !Navigation.ModalStack.Contains(this)))
                {
                    disposed = true;
                    pageLoaded = false;
                    messageQueue.Clear();
                    try { onTornDown(); } catch (Exception ex) { Logging.warn("onTornDown: " + ex.GetType().Name); }
#if IOS
                    detachKeyboardInsetObserver();
#endif

                    var webView = _webView;
                    _webView = null;
                    if (webView != null)
                    {
                        webView.Navigated -= webViewNavigated;
                        webView.Navigating -= webViewNavigating;

                        if (webView.Parent is Layout layout)
                            layout.Remove(webView);

                        webView.Source = null;
                        webView.Handler?.DisconnectHandler();
                        if (memCounted)
                        {
                            memCounted = false;
                            System.Threading.Interlocked.Decrement(ref memHeld);
                            System.Threading.Interlocked.Increment(ref memReleased);
                        }
                    }
                    Logging.info("[MEMDIAG] " + GetType().Name + " released held=" + memHeld
                        + " loaded=" + memLoaded + " released=" + memReleased + " skipped=" + memSkipped);
                }
                else
                {
                    // The guard passed over this page: it is still on a stack, so it keeps its WebView. That is
                    // correct while the page is alive; the count shows a page that never gets a later Dispose.
                    System.Threading.Interlocked.Increment(ref memSkipped);
                    Logging.info("[MEMDIAG] " + GetType().Name + " skipped-on-stack held=" + memHeld
                        + " loaded=" + memLoaded + " released=" + memReleased + " skipped=" + memSkipped);
                }
            }
            catch (Exception ex)
            {
                Logging.error("Exception occured while disposing SpixiContentPage: " + ex);
            }
        }

        public void popPageAsync()
        {
            // If THIS page is an OPEN OVERLAY, "pop" = close the overlay; the screen below was never detached.
            PreloadOp? overlayOp;
            lock (preloadLock)
            {
                overlayOp = overlayStack.Find(o => o.target == this);
            }
            if (overlayOp != null)
            {
                closeOverlay(overlayOp, true);   // back-initiated: with the slide-out
                return;
            }

            // If THIS page is still staging off-screen and gives up (the conversation's path for a bot that is not
            // ready), cancel the preload; do not pop the page that the user sees.
            PreloadOp? op;
            lock (preloadLock)
            {
                op = activePreload;
            }
            if (op != null && op.target == this)
            {
                // Mark BEFORE the cancel: if the timeout has already claimed the present (its main-thread
                // continuation is queued behind this call), the flag makes that continuation drop the page.
                op.abandoned = true;
                cancelPreload(op);
                return;
            }

            // Not an open overlay and not a staging preload. A page that is already DISPOSED is on no stack (a forced
            // Dispose is the one exception), so PopAsync here would take the screen that the user sees.
            if (disposed)
            {
                Logging.warn("popPageAsync on a disposed page — ignored (V-5 / #328)");
                return;
            }

            MainThread.BeginInvokeOnMainThread(async () =>
            {
                // Re-check on the main thread: a Dispose can land between the branch
                // above and this continuation.
                if (disposed)
                {
                    Logging.warn("popPageAsync: page disposed while the pop was queued — ignored (V-5)");
                    return;
                }
                long p1T0 = P1Perf.now();   // [P1] diagnostic, temporary
                Page page = await Navigation.PopAsync(Config.defaultXamarinAnimations);
                p1Pop(page, p1T0);   // [P1] diagnostic, temporary (null → "pop none")
                if (page != null
                    && page is SpixiContentPage)
                {
                    await Task.Delay(200);
                    ((SpixiContentPage)page).Dispose();
                }
            });
        }

        /* [P1] diagnostic, temporary: "pop <kind> ms=<the time of PopAsync>" and the frame window. */
        private static void p1Pop(object? page, long t0)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            string kind = page != null ? P1Perf.kind(page) : "none";
            P1Perf.line("pop " + kind + " ms=" + P1Perf.msSince(t0));
            P1Perf.framesAfter("pop-" + kind);
        }

        public void popToRootAsync()
        {
            // An overlay page "pops to root" by closing every open overlay: the host (HomePage) is the root, and
            // the native stack never covered it.
            List<PreloadOp> overlays;
            lock (preloadLock)
            {
                overlays = new List<PreloadOp>(overlayStack);
            }
            if (overlays.Find(o => o.target == this) != null)
            {
                // Only the top overlay slides, AND only when it is the ONLY one. With a conversation under it,
                // the layer below is torn down at once, and the panel would slide across the bare list.
                bool slideTop = overlays.Count == 1;
                for (int i = overlays.Count - 1; i >= 0; i--)
                {
                    closeOverlay(overlays[i], slideTop && i == overlays.Count - 1);
                }
                return;
            }

            MainThread.BeginInvokeOnMainThread(async () =>
            {
                var mainPage = (Application.Current.MainPage as NavigationPage);
                while (mainPage.Navigation.NavigationStack.Count > 2)
                {
                    var page = mainPage.Navigation.NavigationStack[mainPage.Navigation.NavigationStack.Count - 2];
                    if (page != null)
                    {
                        Navigation.RemovePage(page);
                        if (page is SpixiContentPage)
                        {
                            ((SpixiContentPage)page).Dispose();
                        }
                    }
                }
                if (mainPage.Navigation.NavigationStack.Count > 1)
                {
                    long p1T0 = P1Perf.now();   // [P1] diagnostic, temporary
                    Page page = await Navigation.PopAsync(Config.defaultXamarinAnimations);
                    p1Pop(page, p1T0);   // [P1] diagnostic, temporary (null → "pop none")
                    if (page != null
                        && page is SpixiContentPage)
                    {
                        await Task.Delay(200);
                        ((SpixiContentPage)page).Dispose();
                    }
                }
            });
        }

        public void removePage(Page page)
        {
            // An OPEN OVERLAY is not in the navigation tree: to remove it is to close the overlay (its stage is
            // detached and the page disposed). Navigation.RemovePage on a detached page would leave its stage in
            // the grid.
            if (page is SpixiContentPage overlayCandidate)
            {
                PreloadOp? overlayOp;
                lock (preloadLock)
                {
                    overlayOp = overlayStack.Find(o => o.target == overlayCandidate);
                }
                if (overlayOp != null)
                {
                    if (rideKeeps(overlayOp))
                    {
                        return;   // chat info rides a chat → chat swap (the ride closes it)
                    }
                    closeOverlay(overlayOp);
                    return;
                }
            }

            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (page != null)
                {
                    try
                    {
                        Navigation.RemovePage(page);
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("removePage: " + ex);
                    }
                    if (page is SpixiContentPage)
                    {
                        ((SpixiContentPage)page).Dispose();
                    }
                }
            });
        }

        /* ONE answer for the relation in the member-sheet pushes (SingleChatPage, ContactDetails). C# computes it where
           it builds the push: the shell has no list of contacts. Values: contact | pending | pending-in | none | self;
           "" = unknown (the shell treats "" as none and hides the money actions). */
        public static string contactRelationFor(Address address)
        {
            if (address == null) return "";
            try
            {
                var self = IxianHandler.getWalletStorage().getPrimaryAddress();
                if (self != null && address.SequenceEqual(self)) return "self";
                Friend fr = FriendList.getFriend(address);
                if (fr == null || fr.pendingDeletion) return "none";
                if (fr.approved && fr.state == FriendState.Approved) return "contact";
                // RequestReceived has its own word, so that the badge can say "Request received". The same
                // safety class as "pending": no request button, no money actions.
                if (fr.state == FriendState.RequestReceived) return "pending-in";
                // RequestSent AND every other state that is not Approved: no request button, no money actions.
                return "pending";
            }
            catch (Exception ex)
            {
                Logging.warn("contactRelationFor: " + ex.GetType().Name);
                return "";
            }
        }

        /* The GUARDED send of a contact request, shared by SingleChatPage and ContactDetails (the member sheet opens
           on both): the self guard · the heal of pendingDeletion · the alert "already exists" · addFriend,
           sendContactRequest and the request-sent marker. The address comes in the WebView URL: parse it in a
           try/catch, and never throw in onNavigating. */
        public void sendContactRequestGuarded(string str_address)
        {
            Address address;
            try
            {
                address = new Address(str_address);
            }
            catch (Exception ex)
            {
                Logging.warn("sendContactRequest: invalid address payload: " + ex.GetType().Name);   // the TYPE only: the message carries the address
                return;
            }
            // The self guard (as ContactNewPage has).
            if (address.SequenceEqual(IxianHandler.getWalletStorage().getPrimaryAddress()))
            {
                // ?? fallbacks: _SL can answer null.
                displaySpixiAlert(SpixiLocalization._SL("contact-self-title") ?? "That's your address", SpixiLocalization._SL("contact-new-invalid-address-self-text") ?? "The address you have entered is your own address.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
                return;
            }
            // Heal pendingDeletion; tell the user when the contact exists.
            Friend existing = FriendList.getFriend(address);
            if (existing != null && existing.pendingDeletion)
            {
                FriendList.removeFriend(existing);
                SReactionFlags.clear(existing.walletAddress?.ToString());    // the contact that is added again starts without the old heart
                SAppDeclines.clear(existing.walletAddress?.ToString());   // its declined app rows go too
                SentSweepOnForget.forget(existing.walletAddress?.ToString());   // the joined rows, the played clips and the photo groups go with it too
                CoreMessageWriter.arrivals.forgetAddress(existing.walletAddress.ToString());   // the contact starts with no kept arrival
                SNotificationPrefs.forgetContact(existing.walletAddress?.ToString());   // the contact starts unmuted
                UIHelpers.shouldRefreshContacts = true;
                existing = null;
            }
            if (existing != null)
            {
                displaySpixiAlert(SpixiLocalization._SL("contact-exists-title") ?? "Already in your contacts", SpixiLocalization._SL("contact-new-invalid-address-exists-text") ?? "This contact is already added.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
            }
            else
            {
                Friend new_friend = FriendList.addFriend(FriendType.Normal, FriendState.RequestSent, address, null, address.ToString(), null, null, 0);
                if (new_friend != null)
                {
                    new_friend.save();
                    SRequestIgnore.remove(address.ToString());   // the user's own request is their latest word: take the address off the ignore list BEFORE the send (a send that throws must not leave it listed)

                    UIHelpers.shouldRefreshContacts = true;

                    StreamProcessor.sendContactRequest(new_friend);
                    // Mark the outgoing request (the request row and the Requests chip).
                    HomePage.writeRequestSentMarker(address);   // the marker must not count as unread
                    if (new_friend.approved)
                    {
                        CoreProtocolMessage.resubscribeEvents();
                    }
                }
            }
        }
    }
}