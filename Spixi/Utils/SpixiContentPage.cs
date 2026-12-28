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
using UIKit;        // iOS-29 r2 (#303): native keyboard-frame observer
using Foundation;
#endif

#if WINDOWS
using Microsoft.Web.WebView2.Core;
using Microsoft.Maui.Platform;
#endif

namespace SPIXI
{
    public partial class SpixiContentPage : ContentPage, IDisposable
    {
        public bool CancelsTouchesInView = true;
        // #903 r2: `volatile` — sendMessage reads it from POOL threads (the 2 s tick, and since
        // #903 every tx-detail burst) while the UI thread flips it and drains the queue.
        public volatile bool pageLoaded = false;
        /* ★ V-10 (#46 loop 2026-08-29): written from the loader thread (loadMessages runs
         * on a Task.Run and pushes through sendMessage) and drained on the main thread,
         * with no lock. PRE-EXISTING — #619 added no new thread pair — but a plain Queue
         * has no defined behaviour under that pattern, and the fix is one word with no
         * behaviour delta. */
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

        /* ★ S15 (O-11, #1293): `supportsRawDataUriArgs` is GONE. It was the receiver gate of Utils.sendUiCommand's raw
         * data-URI fast path (#340: true for every loadPage'd shell, false for MiniAppPage's third-party document), and
         * that fast path is removed — every argument is base64 again, for every page — so nothing read it any more.
         * Reversal: git restore this property + the raw_data_uri_ok ternary and isTransportSafeDataUri in Utils.cs. */

        /* ★ Session N (legacy purge): `rethemesByPush` (N71, #421) is GONE. It answered
         * "does this page re-theme from a `setTheme` push, or only from a regenerate?",
         * and the only pages that answered "regenerate" were the four legacy documents
         * whose theme was a `<link href="css/*SL{SpixiThemeMode}">` baked at generatePage
         * time. Those documents are deleted, so every page the theme sweep enumerates
         * (getLiveShellPages filters on hasGeneratedContent) re-themes by push, and the
         * sweep's reload() branch went with the property. Reversal: git restore this
         * property + the UIHelpers.pushThemeToAllPages branch that read it. */

        /* ★ N66 (#385, review MAJOR-1): does this page hold content WE generated?
         * reload() can only help such a page — it re-runs generatePage, which is where
         * the *SL{SpixiThemeName} / *SL{} substitution happens. For a page with no
         * generated content reload() falls through to a raw _webView.Reload(), which
         * re-serves the SAME document and restarts it for nothing.
         * MiniAppPage is the one page in the tree that assigns _webView directly instead
         * of calling loadPage, so this is false exactly there — third-party content stays
         * structurally excluded from our sweeps, the same rule stated at the iOS keyboard
         * observers below. Without this an OS auto-dark flip would restart a running
         * mini-app from its entry point and destroy its state, for zero theme gain. */
        public bool hasGeneratedContent
        {
            get
            {
                return loadedHtmlFileName != null;
            }
        }

        /* ★ S9 A3 #1173 (8) (#1246): a page that paints its OWN ground over the app — the desktop Downloads dialog (a
         * native scrim around a centred card, the CallPage Windows model: the WebView2 cannot be see-through, so it is only
         * ever card-sized and everything around it is native). True → pushPageLoaded's stage stays TRANSPARENT and
         * applyPageSurfaceColor leaves the page's root content alone (the WebView keeps the surface). Default false. */
        internal virtual bool ownsStageGround
        {
            get { return false; }
        }

        /* ★ S9 A-FLASH C2 (#1205, Damir's clip: every HELD chat open = ~100 ms of chat, then ONE flat-grey frame; cold opens
         * without the hold do not). Mechanism (lead + agents, from the frame grab): the hold set the chat's NATIVE
         * android.webkit.WebView base colour Transparent at start and back to the page surface at release
         * (setHoldGrounds) — WebView.setBackgroundColor changes Chromium's compositor base layer, which forces a full
         * re-raster: the grey frame. The chat WebView's native base is now TRANSPARENT for its whole life (the renderer
         * already creates it transparent, WebViewRenderer.cs AND-19) and is never changed around the hold; only the MAUI
         * grounds (stage, page content, the renderer ViewGroup under the WebView) move. Nothing shows through: chat.html
         * paints its own opaque ground (`html, body { background: var(--surface-screen) }`), and under it sits the MAUI
         * ground — the #248 resize backing is unchanged. Every other page (the F1 lock fix above) keeps setting it. */
        private bool keepsNativeWebViewTransparent
        {
            get { return this is SingleChatPage; }
        }

        /* ★ S10 F1 (#1254): the chat's MAUI WebView ground too — Android only, where the compat renderer maps it onto the
         * handler's platform view, a layer of the WebView stack (applyPageSurfaceColor sets it Transparent once;
         * setHoldGrounds, Android-only, never writes it). */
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

        // The native surface painted behind (and on) this page's WebView — chosen per
        // shell so the pre-paint frame matches what the shell will render (N1/N3).
        protected Color pageSurfaceColor = ThemeManager.getSurfaceColor();
        // ★ N73: the same value as a hex string, for the Android system-bar strip.
        private string pageSurfaceColorString = ThemeManager.getSurfaceColorString();

        // Redesigned shells sit on --surface-screen; the REMAINING legacy blue-themed
        // pages keep the legacy colour (don't trade one mismatch for another — audit m3);
        // the lock shell is always-dark by design.
        private static Color surfaceColorFor(string html_file_name)
        {
            return Color.FromArgb(surfaceColorStringFor(html_file_name));
        }

        /* ★ AND-7b (#407, Damir F5 2026-08-19): which colour decides the SYSTEM BAR GLYPHS.
         *
         * Before full bleed the strip was the activity root background, so one colour per
         * PAGE was the whole truth. Now the WebView paints under the status bar, so the
         * pixels behind the clock are whatever the SHELL draws there — and on the home
         * shell that changes per TAB: a light topbar on Chats and Apps, the dark hero on
         * Wallet. One page-level answer cannot be right for both, which is why the glyphs
         * went dark over the wallet hero.
         *
         * HomePage overrides this. Every other page has one surface all the way across,
         * so the default is the page surface it already paints behind its WebView. */
        /* ★ AND-7e (#410, Damir F5 2026-08-19): the BOTTOM colour, resolved LIVE.
         *
         * #408 made the TOP live and left the bottom reading the cached
         * `pageSurfaceColorString` — which is refreshed only by applyPlatformPageChrome.
         * The repaint paths that do NOT go through it (a tab switch, a theme change)
         * therefore painted the navigation bar with whatever the theme was at the last
         * page LOAD. Damir's two screenshots are the proof and they invert cleanly: a
         * LIGHT app reported `bottom=#13171b` and a DARK app reported `bottom=#f9fafb`.
         * Exactly one theme behind, in both directions — a cache, not a race. */
        protected string liveSurfaceColorString()
        {
            return surfaceColorStringFor(loadedHtmlFileName ?? "");
        }

        /* ★ Session P: may THIS page paint the Android system-bar strip on its chrome pass?
         * True for every page but the blank chat spare (SingleChatPage overrides: `friend !=
         * null`). Read in applyPlatformPageChrome only; repaintSystemBars resolves the
         * VISIBLE page itself and never reaches a hidden stage. */
        protected virtual bool ownsSystemBarStrip
        {
            get { return true; }
        }

        protected virtual string systemBarSurfaceColorString()
        {
            /* ★ AND-7c (#408, Damir F5 2026-08-19): resolve LIVE, never from the cached
             * field. `pageSurfaceColorString` is baked once in applyPageSurfaceColor at
             * loadPage time, so it drifts from the theme the shell is actually rendering —
             * which is what put LIGHT glyphs over the light Chats and Apps tabs. The
             * device proved it in one frame: the wallet override (which asks ThemeManager
             * live) reported the LIGHT hero #3050bd while this default reported the DARK
             * surface #13171b, in the same session. Both branch on the same resolved
             * appearance, so they can only disagree if one of them is stale. */
            return liveSurfaceColorString();
        }

        // ★ N73 (#391): the same answer as a hex string — Android's bar-strip painter
        // takes one (SPlatformUtils.setEdgeToEdge), and round-tripping a Color back to
        // hex for it would be a second source of truth.
        private static string surfaceColorStringFor(string html_file_name)
        {
            switch (html_file_name)
            {
                case "lock.html":
                    return "#13171b";
                /* ★ N73 (#391): the LAUNCH flow is fixed dark in both themes (the shell
                 * pins data-theme="dark" and paints --gradient-launch), but this returned
                 * the THEMED surface — so in light mode the native ground behind and
                 * around a dark screen was light. That is the wrong status-bar strip
                 * Damir reported on welcome and on the account-creation screen. The value
                 * is the TOP of --gradient-launch (linear 200deg, first stop), and the
                 * shell's own html/body background + instant-bg use the same one, so the
                 * strip, the pre-paint frame and the first painted pixels all agree.
                 * The lock keeps its own #13171b until Damir converges the two gradients
                 * (tokens.css --gradient-lock note). */
                case "intro.html":
                    return "#1b163c";
                /* ★ #1074 (call premium): the call surface is DARK in both app themes (Damir's
                 * pick D1 — calls read dark, like the platform dialers). Same value as call.html's
                 * --call-ground and its instant html background, so the native stage, the
                 * pre-paint frame and the first painted pixels agree (no light flash on a ring). */
                case "call.html":
#if WINDOWS || MACCATALYST
                    /* ★ #1080 F8/F9: on desktop the call page is SEE-THROUGH (CallPage.stageGround) — the ring's
                     * scrim dims the app behind it and the card rounds itself. The WebView2 default background
                     * (alpha 0) and the page/content backgrounds follow this value. */
                    return "#00000000";
#else
                    return "#14161c";
#endif
                // ★★ L1 (#640): wallet_request.html and wallet_send_2.html left this list
                // with the pages that loaded them (WalletReceivePage / WalletSend2Page,
                // both deleted). ★ Session N (legacy purge): wallet_recipient.html and
                // address.html left it too — the last two legacy documents, deleted with
                // WalletRecipientPage (address.html had no loader since upstream a50c7334).
                // wallet_sent.html left this list at #259 (B3 redesigned shell,
                // instant-bg = --surface-screen) — stale legacy-blue entry fixed with
                // the edge-to-edge batch (pre-paint frame now matches the shell).
                default:
                    return ThemeManager.getSurfaceColorString();
            }
        }

        /* ★ Session K [WV2] — TEMPORARY, Windows only: the stamp pair for the WebView2 ghosts
         * (#754 Account ↔ Contacts shows the previous page's HTML for ~½ s; #755 chat-info
         * opens white for ~½ s). One clock per page from loadPage: `navigated` = the document
         * committed (WebView2 NavigationCompleted) · `present` = the stage is on glass. A ghost
         * that lives BETWEEN those two is WebView2 painting nothing yet (the background fix
         * beside it, applyPageSurfaceColor); a ghost AFTER present is the compositor re-attach
         * (#248's class). Goes to ixian.log on Windows (console mirror is Android-only, #751).
         * Fixed words + integers; retire with the [CDPERF] set. */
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
            if (!memCounted)   // [MEMDIAG] — per INSTANCE, so a re-load never double-counts
            {
                memCounted = true;
                System.Threading.Interlocked.Increment(ref memHeld);
                System.Threading.Interlocked.Increment(ref memLoaded);
            }
#if WINDOWS
            wv2Stamp("load");
#endif

            // N1/N3 flicker: paint the surface this page's shell renders, in the CURRENT
            // theme, behind (and on) the WebView so any pre-paint native frame matches the
            // shell about to load — in BOTH themes (theme-aware by requirement; a hardcoded
            // dark bg breaks light mode — that was the reported light-mode dark flash).
            applyPageSurfaceColor();

            _webView.Source = generatePage(html_file_name);
            _webView.Navigated += webViewNavigated;
            _webView.Navigating += webViewNavigating;
        }

#if ANDROID
        /* ★ #1132 lever 1 (A1, #1130): THE native android.webkit.WebView behind a MAUI WebView, or null. Every WebView in
         * this app rides the compat renderer (MauiProgram AddCompatibilityRenderer), so Handler.PlatformView is the
         * SpixiWebviewRenderer2 ViewGroup and the WebView is its `.Control` — all 42 walk opens logged
         * `pv=spixiwebviewrenderer2`, so a direct cast was null on every one. A mini-app WebView (ClassId "miniapp") answers
         * null: it keeps the engine's white base (AND-19 / #334, WebViewRenderer CreateNativeControl). ONE home for the lookup. */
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

        /* ★ N71 (#421, break-my-verdict MAJOR-1): INTERNAL, so the theme sweep can
         * refresh a page's native backing WITHOUT the rest of the chrome pass.
         * applyPlatformPageChrome() looks page-local and is not: on Android it calls
         * SPlatformUtils.setEdgeToEdge, which paints the ACTIVITY root view and the
         * window insets controller — one process-wide pair of bars. Calling it once
         * per enumerated page made the LAST page in the list decide the status-bar
         * glyph colour, overwriting the repaintSystemBarsFor(null) both callers run
         * two lines earlier from the VISIBLE page. That is the AND-7b/c/d/e defect
         * (#407–#410) reintroduced, on the wallet hero and the lock screen.
         * This method has no global side effect: page background, content background,
         * WebView background, and the two cached surface fields. */
        internal void applyPageSurfaceColor()
        {
            pageSurfaceColorString = surfaceColorStringFor(loadedHtmlFileName ?? "");
            pageSurfaceColor = Color.FromArgb(pageSurfaceColorString);
            this.BackgroundColor = pageSurfaceColor;
            if (Content != null && !ownsStageGround)   // ★ S9 A3 #1173 (8): a dialog page paints its own scrim on its root
            {
                Content.BackgroundColor = pageSurfaceColor;
            }
            if (_webView != null)
            {
                /* ★ S10 F1 (#1254): on the chat (compat renderer) a MAUI BackgroundColor write is mapped onto the WebView stack —
                 * VisualElementRenderer.UpdateBackgroundColor → ViewHandler.MapBackground → the handler's PlatformView
                 * .UpdateBackground. The in-repo [P1] a1 log reads `pv=spixiwebviewrenderer2`: that PlatformView is the RENDERER
                 * (the ViewGroup hosting the SpixiWebview), not the native WebView itself (MAUI 10.0.71 ViewRenderer.cs:34 would
                 * allow either). Whichever layer it lands on, a background change there around the hold is the suspect of the
                 * grey frame — the fix removes the write either way (the `hold nbg … vg=` probe shows both layers). The chat's
                 * MAUI WebView is Transparent ONCE (compare, no repeat write) and never the surface colour; its resize backing
                 * is the stage / content grounds (re-coloured on a theme flip by recolourStagedGrounds). Every other page — and the chat on iOS / Mac / Windows (no compat renderer; an
                 * iOS WKWebView with a clear ground could flash its own white) — unchanged. */
                if (!keepsMauiWebViewTransparent)
                {
                    _webView.BackgroundColor = pageSurfaceColor;
                }
                else if (!Colors.Transparent.Equals(_webView.BackgroundColor))
                {
                    _webView.BackgroundColor = Colors.Transparent;
                }
#if ANDROID
                /* ★ F1 (2026-08-22, Damir on device: a WHITE flash before the lock).
                 *
                 * The 2026-08-21 log ruled out every layer we had been guessing at. The MAUI
                 * page and the MAUI WebView both read back #13171B, and the window ground is
                 * #144576 — measured, splash BLUE, not light. Nothing we control is white.
                 *
                 * What is left is the ANDROID WEBVIEW'S OWN RENDERER, which paints its
                 * default white until the document commits its first frame. `BackgroundColor`
                 * above sets the MAUI cross-platform view; it does NOT reliably reach the
                 * native android.webkit.WebView underneath, so the renderer keeps its
                 * default. Setting it on the platform view is the only thing that does.
                 *
                 * ★ This matches the device result exactly, which is why it is worth doing
                 * rather than probing again: RESUME now PASSES (1.2) because the lock's
                 * WebView is already loaded and painted, while COLD START still fails (1.5)
                 * — and cold start is precisely the path with a 461 ms gap between the push
                 * and `lock/webview-onload`, i.e. 461 ms of un-painted renderer.
                 *
                 * Handler may be null when this runs from the constructor, before the view is
                 * realised; the later calls (webViewNavigated, OnAppearing, theme sweeps) each
                 * re-apply it, so the value lands as soon as there is something to land on. */
                try
                {
                    Android.Webkit.WebView? nativeWebView = nativeWebViewOf(_webView);   // ★ #1132 lever 1 (A1): the cast used to be null here too
                    if (nativeWebView != null && !keepsNativeWebViewTransparent)   // ★ S9 A-FLASH C2 (#1205): the chat keeps the renderer's transparent base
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
                /* ★ Session K (#755, Damir on Windows: chat-info open shows a WHITE pane for ~½ s;
                 * #754's Account ↔ Contacts ghost is the same family). WebView2 paints its
                 * DefaultBackgroundColor — white out of the box — until the document's first
                 * frame. webViewNavigating sets it, but that handler runs on the first NAVIGATION
                 * event, and a staged overlay's WebView can be composed before then. The same
                 * shape as the Android F1 block above: apply it HERE, on every surface pass,
                 * as soon as the platform view exists (null before the handler connects; the
                 * later passes land it). Idempotent, cosmetic, never throws past the log. */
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
            /* ★ S13 (#1275): the S12 window-root ground call is gone (it lightened the Windows title bar in light mode). */

            /* ★ F1 INSTRUMENTATION (log only), gated to the LOCK so the log is not flooded
             * — this runs on every page load and every theme sweep.
             *
             * ★ SOURCE FINDING worth recording, because it CORRECTS the verdict's
             * candidate order for the white flash. The verdict's first candidate was "the
             * Android window background (MainTheme) is light and shows between the modal
             * push and the lock's first paint". It is not light: styles.xml:37 sets
             * android:windowBackground to @layout/splash_screen, whose base layer is
             * #144576 — splash BLUE. And the page itself is not light either: this method
             * runs from loadPage inside the LockPage CONSTRUCTOR, before the modal push,
             * and paints page, content AND WebView #13171b (surfaceColorStringFor's
             * "lock.html" case).
             *
             * So neither native layer can produce a WHITE frame, which leaves the Android
             * WebView's own renderer painting white before lock.html's instant-bg (#203)
             * commits. This line prints the three colours actually applied; the phase
             * timeline (pause/push-requested → lock/webview-onload) measures the window it
             * happens in. Together they decide it — measurement, not a third guess. */
            if ((loadedHtmlFileName ?? "") == "lock.html")
            {
                /* ⚠ AUDIT MINOR: READ BACK the properties, do not echo the value we just
                 * assigned. The single surviving F1 suspect is "the WebView renderer paints
                 * white before lock.html's instant-bg commits" — precisely the case where
                 * what we set is not what is on screen — and a probe that reprints its own
                 * input cannot tell "set and stuck" from "set and overridden". */
                /* ★ F1/F2 PROBE (2026-08-22): the real view stack, not what we believe it to
                 * be. Two hypotheses for F2 are dead — the bars ARE repainted dark, and
                 * painting the window did not fix it either. This prints what each layer's
                 * background actually IS at the moment the lock is up, so the next round has
                 * a measurement instead of a third guess. Lock-gated, so it cannot flood. */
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

        /** ★ S10 #46 r1 M5 (main thread, AFTER page.applyPageSurfaceColor — UIHelpers.pushThemeToAllPages): the chat's MAUI
         *  WebView no longer carries the surface colour (F1), so a theme flip must re-colour the grounds UNDER it — the stage
         *  and the moved page content of every op that stages / shows this page. MAUI views only, never the WebView; skipped
         *  while a hold keeps them transparent. Every other page: nothing (its WebView still carries the colour). */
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

        /* ★ #1093 (B4/B5): the colour WebView2 paints under the document (DefaultBackgroundColor, Windows only).
         * The page surface by default. WinUI 3's WebView2 has NO transparent ground (an alpha-0 value is drawn
         * as the theme page brush — Microsoft Learn "WebView2 in WinUI 3", microsoft-ui-xaml #2992/#6527), so a
         * page that needs "see-through" must size its WebView to its content and override this with the colour
         * behind it (CallPage). Used only in the #if WINDOWS blocks. */
        protected virtual Color webViewDefaultGround()
        {
            return pageSurfaceColor;
        }

        protected void webViewNavigating(object? sender, WebNavigatingEventArgs e)
        {
            // "Load then move" (N1/N3): the shells signal ixian:onload once booted; if this
            // page is currently being preloaded off-screen, that signal presents it (pages
            // that reveal later — the conversation — set deferPreloadReady and call
            // signalPreloadReady() themselves at their reveal point). This handler runs
            // AFTER the page's own onNavigating (multicast subscription order), so the
            // page has already processed its onload data pushes when we present.
            // StartsWith (not Equals) on purpose: AppDetailsPage's own handler matches
            // "ixian:onload" by prefix too; presenting is only ever the page's own signal.
            if (!deferPreloadReady
                && e.Url != null
                && e.Url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                signalPreloadReady();
            }
            /* ★ #1132 lever 5: a chat spare TAKEN while warming attaches HERE — its shell just booted (this handler runs
             * after SingleChatPage.onNavigating marked it READY). Posted, so it runs after this event; once (Exchange). */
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
            // WebView2 paints its DefaultBackgroundColor (WHITE out of the box) until the
            // document's first paint — the white flash on every push in dark mode. Match
            // it to this page's themed surface so the pre-paint frame is invisible.
            // ToWindowsColor, NOT ToPlatform: on WinUI ToPlatform(Color) yields a Brush,
            // but WebView2.DefaultBackgroundColor takes a Windows.UI.Color (CS0029).
            mauiWebView.DefaultBackgroundColor = webViewDefaultGround().ToWindowsColor();   // ★ #1093
            CoreWebView2 coreWebView2 = mauiWebView.CoreWebView2;
            if (coreWebView2 == null) return;
            coreWebView2.Settings.IsStatusBarEnabled = false;
            /* ★ Session Safety (O-02, P37): this runs on EVERY navigation of every page's WebView — MiniAppPage subscribes
             * it too — so it would turn DevTools back on after WindowsWebViewHandler dropped them for the mini app. Flag ON +
             * the ClassId="miniapp" marker (the sender's or this page's WebView): kept OFF. Flag OFF / every shell = true. */
            bool winMiniApp = SpixiFlags.WinAppMarker
                && (SafetyRules.isMiniAppMarker((sender as WebView)?.ClassId) || SafetyRules.isMiniAppMarker(_webView.ClassId));
            coreWebView2.Settings.AreDevToolsEnabled = !winMiniApp;
#if SPIXI_DEV_COEXIST
            p1HookConsole(coreWebView2, (sender as WebView)?.ClassId == "miniapp" || _webView.ClassId == "miniapp");   // ★ P-1 (#1127) — TEMPORARY
#endif

#endif
        }

#if WINDOWS && SPIXI_DEV_COEXIST
        /* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set. WebView2 has no console → log path, so the shells'
         * `[P1] ` lines reach ixian.log through the DevTools protocol (Runtime.consoleAPICalled). Dev builds only, our
         * WebViews only (never ClassId="miniapp"), once per CoreWebView2; only a string first argument that passes
         * P1Perf.isValidLine is logged — nothing else from the console ever is. */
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
                    /* (#46 r3 MINOR-2) no stack trace on console events: V8 attaches up to 200 frames (~160 bytes each), so a
                     * deep call chain pushed a shell line past the pre-filter cap and it was dropped silently */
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

            // ★ V-10: TryDequeue, not Count-then-Dequeue. A concurrent queue makes the
            // check-then-take pair a race of its own — the loader thread can drain a
            // slot between the two on any queue implementation that allows it.
            while (messageQueue.TryDequeue(out string message))
            {
                evaluateJavascript(message);
            }
        }

        public void sendMessage(string msg)
        {
            if (P1Perf.enabled)
            {
                try { p1SpareAfterPush(msg, !(pageLoaded && _webView != null)); } catch (Exception) { }   // ★ #1166 lever 4 probe — TEMPORARY
            }
            if (pageLoaded && _webView != null)
            {
                evaluateJavascript(msg);
            }
            else
            {
                messageQueue.Enqueue(msg);
                /* #903 r2 (break-my-verdict, HYPOTHESIS-grade window, certain consequence): a pool
                 * thread that read `pageLoaded == false` a moment before the UI thread flipped it
                 * and DRAINED the queue enqueues into a queue nothing drains again — the message
                 * is stranded for the page's life. For a tx detail that is the first burst of a
                 * Final transaction: a permanently blank card. Re-check after the enqueue.
                 * r3: the drain is POSTED to the main thread, never run here. A second drainer on
                 * THIS thread is memory-safe (concurrent queue, TryDequeue) and NOT order-safe:
                 * its deliveries are posted while the UI thread's are inline, so the drainer that
                 * dequeues the EARLIER message can deliver it LATER — `addEntry` before
                 * `clearEntries` = the staged row wiped and an empty card committed. Posting the
                 * drain keeps every dequeue on one thread, in queue order, and anything this
                 * thread sends directly afterwards is posted behind it. */
                if (pageLoaded && _webView != null)
                {
                    MainThread.BeginInvokeOnMainThread(processMessageQueue);
                }
            }
        }

        /* ★ Session N (legacy purge): `hasLegacyPageChrome` is GONE. It was the roster
         * of Raw/html documents with NO viewport-fit=cover meta (address.html · apps.html
         * · settings_lock.html · wallet_recipient.html), which kept the historical native
         * inset padding on iOS/Android and were re-themed by reload() instead of a push.
         * All four are deleted (none was reachable — see DECISIONS Session N), so every
         * document loadPage can load is a redesigned shell that pads itself in CSS. The
         * only page that still takes the native inset is the one that never calls
         * loadPage: MiniAppPage (`!hasGeneratedContent`, third-party HTML). Detector for a
         * regression, if a no-viewport-fit document is ever added again:
         *   for f in Spixi/Resources/Raw/html/*.html; do grep -L 'viewport-fit=cover' $f; done
         * — the smoke suite pins that loop's output to empty. */

        // Platform page chrome (safe-area padding + themed page background). Called at
        // the historical point (webViewNavigated → checkIfPageLoaded) AND re-applied
        // after a load-then-move present: for a preloaded page the historical call runs
        // while the page is staged off-screen, where iOS SafeAreaInsets() reads ZERO —
        // without the re-apply every preloaded page would render under the notch (audit M2).
        internal void applyPlatformPageChrome()
        {
            /* ★ AND-7c (#408, Damir F5 2026-08-19): re-derive the page surface from the
             * LIVE theme before anything is painted with it. `pageSurfaceColorString` and
             * `pageSurfaceColor` are baked once at loadPage time, so after a theme change
             * they sit one theme behind the shell — the pre-paint frame goes light behind
             * a dark shell, and on Android the bar glyphs are chosen from the wrong
             * luminance. Every chrome pass refreshes them now: page load, re-present, and
             * OnAppearing. Idempotent, cross-platform, and it costs one switch. */
            applyPageSurfaceColor();
#if IOS || MACCATALYST
            // iOS-1/3/4 edge-to-edge: redesigned shells draw under the status bar + home
            // indicator (viewport-fit=cover is in every shell; fixed chrome pads itself
            // via env(safe-area-inset-*), which WKWebView populates live per WebView —
            // including after a load-then-move present, with no M2-style re-read race).
            // The themed page background stays: it is the pre-paint frame (N1/N3) and
            // the transition/keyboard backing. Only the mini-app page keeps the native
            // inset (Session N: the legacy documents that also did are deleted).
            /* ★ AND-7 sibling (#401), and the fix security-review MAJOR #6(b) asks for:
             * `!hasGeneratedContent` is TRUE exactly for MiniAppPage, which never calls
             * loadPage (it points its WebView at the publisher's own entry point). That
             * page carries THIRD-PARTY HTML, which cannot be assumed inset-aware — #282
             * dropped the blanket padding on the premise that every non-legacy page is a
             * viewport-fit shell we wrote, and mini-app UIs have been rendering under the
             * notch and the home indicator since. Same one-token classification the
             * Android branch below uses; MAJOR #6(a), the link-handoff trust tier, is a
             * separate and still-open ask. */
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
            /* ★ #993 (M6) DIAGNOSTIC (#294): the title-bar hairline is drawn by the shells at
             * y = --safe-top (base.css) and is ZERO tall when that inset is 0. Whether the Mac
             * WebView really sits under the transparent title bar is a device fact. Logged when the
             * value CHANGES, not once (review: the first pass can run staged off-screen, where the
             * inset reads ZERO — see the comment above applyPlatformPageChrome). A number, no page
             * or user data. A steady `top=0` on screen = the native title bar sits ABOVE the
             * WebView, the CSS line stays 0 px and the fix is native. */
            if (hasGeneratedContent)
            {
                try
                {
                    double macTop = this.On<iOS>().SafeAreaInsets().Top;
                    /* ★ #1035 (#46 auditor C, m1): an OVERLAY-presented page (chat, contact details,
                     * the Account pane, the tx detail) is never presented itself — its Content is
                     * moved into HomePage's stage, so ITS safe area reads 0. The window's inset is
                     * logged beside it. */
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
                    /* ★★ B2 (office walk #1084, OV.13/14: "the top bars are pushed down, the rail logo is
                     * cut by the hairline"): #1035 pushed max(page, WINDOW) on the premise that every
                     * WebView reaches the window top (#993). The Mac log disproves it — page 0 / window 41
                     * on screen, and R.6 had env(safe-area-inset-top) = 0 — so the native title bar sits
                     * ABOVE the WebView and the window's 41 was added a SECOND time (double inset). The
                     * push is now the WebView's MEASURED overlap with the title-bar region: the window
                     * inset minus the WebView's own top in window coordinates, never below 0. It is
                     * right in both worlds — 0 when the bar is above the WebView, the full inset if a
                     * WebView ever sits under a transparent bar — and it does not depend on which page
                     * or stage presents the WebView. Unknown (not in a window yet: staged off-screen) =
                     * NO push; the re-present chrome pass pushes. */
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
            /* ★ N73 (#391): repaint the system-bar strip for THIS page. On Android the
             * visible status/nav strip is the activity root background (both bars are
             * transparent, MainActivity + AND-6), and it was painted from the APP THEME
             * — so a fixed-dark screen (launch, lock) in light mode got a light strip
             * above it, and dark bar icons on top of that dark screen. The colour is the
             * one this page already paints behind its WebView, so the two can never
             * disagree; every other page passes the themed surface, i.e. exactly the old
             * value. Also re-run on OnAppearing, so walking BACK to a page repaints. */
            /* ★ AND-7d (#409): the BOTTOM keeps the page surface — the root-view background is
             * still visible behind the OS navigation controls — and only the TOP takes the
             * per-tab answer. One colour for both painted the nav bar blue on Wallet. */
            /* ★ F2 INSTRUMENTATION (log only) — AUDIT MAJOR. `repaintSystemBars` is NOT the
             * only way the system-bar strip gets painted, and it is not even the one that
             * runs for the pause lock: applyPlatformPageChrome reaches setEdgeToEdge from
             * webViewNavigated→checkIfPageLoaded AND from OnAppearing, both of which the
             * lock takes. Instrumenting only the other path would have printed `bars/skip`
             * with no `bars/repaint` while setEdgeToEdge had in fact already run twice —
             * a FALSE "never repainted" verdict, pointing the next round at a fix that
             * cannot work. That is exactly how F3 got two wrong fixes; this batch exists
             * so F2 does not repeat it. Source-tagged so the two paths are told apart. */
            /* ★ Session P: the strip is PROCESS-WIDE (the header above), so a page that does
             * not yet own a conversation must not paint it — the blank chat spare loads while
             * the user may be looking at the Wallet hero. Everything below this gate is
             * page-local and still runs for it. `attach` re-runs this pass once the page owns
             * its conversation. */
            if (ownsSystemBarStrip)
            {
                SPIXI.Meta.SLockDiag.barsRepainted("pageChrome:" + GetType().Name,
                    liveSurfaceColorString(), systemBarSurfaceColorString());
                SPlatformUtils.setEdgeToEdge(liveSurfaceColorString(), systemBarSurfaceColorString());
            }

            /* ★ AND-7 (#396/#401) FULL BLEED — the Android half of the iOS-#282 rule.
             * MainActivity no longer pads the root content view at the top, so the page
             * tree reaches y=0 and a redesigned shell paints its own chrome under the
             * status bar (the launch gradient and the wallet hero bleed; every topbar
             * grows by the inset and keeps its surface). The inset reaches the shells as
             * the *SL{AndroidInsetTop} carrier, in CSS px, on the first frame.
             *
             * One kind of page CANNOT do that and keeps the native padding instead
             * (the same case iOS enumerates above): MINI-APP pages, which never call
             * loadPage, so loadedHtmlFileName is null. That is third-party content: it
             * must never be asked to handle an inset it was not told about (the standing
             * rule that our sweeps structurally exclude mini-app WebViews). The legacy
             * Raw/html documents that used to share this branch (no viewport-fit=cover,
             * no env() chrome) are deleted — Session N.
             *
             * This REPLACES the Android-15 modal branch that padded every modal by
             * `MainActivity.Insets.Value.Top / 3` — a hardcoded density divide that only
             * existed because the root padding did not reach a modal container. With no
             * root top padding, every page is unpadded the same way and the lock, the
             * call surface and scan pad themselves in CSS like every other shell. */
            if (!hasGeneratedContent)
            {
                // ★ AND-45 (Session Y): a mini-app page keeps NATIVE padding at the bottom too —
                // third-party content is never asked to handle an inset it was not told about.
                // BottomInsetDip is the nav-bar CONSTANT (keyboard-independent): with the keyboard
                // up the root pads (ime − navBar) and this pads navBar, so the page ends at the
                // keyboard in both states with no refresh (the #46 loop on this batch).
                // #926 (r-review MINOR-6): the SIDES too — a side-edge nav bar or a landscape cutout
                // was never padded for third-party content. Still a chrome-pass value (a mini-app
                // rotated in place keeps it until its next chrome pass — logged, AND-48).
                this.Padding = new Thickness(MainActivity.LeftInsetDip, MainActivity.TopInsetDip, MainActivity.RightInsetDip, MainActivity.BottomInsetDip);
            }
            else
            {
                this.Padding = new Thickness(0);
                /* ★ AND-7 (audit MINOR): the carrier is baked at generatePage time, so a
                 * document that is ALREADY OPEN when the inset changes keeps the old value.
                 * The activity handles Orientation/ScreenSize itself (MainActivity's
                 * ConfigurationChanges), so nothing re-generates. Re-push the current value
                 * on every page-chrome pass — page load, re-present, and OnAppearing — which
                 * heals a stale inset on the next visit to any screen.
                 * Reaches only pages that loaded a redesigned shell — every one defines
                 * window.setInsetTop in its head script; mini-app WebViews do not, and
                 * they keep native padding anyway (the branch above).
                 * #924: a rotation while a page is on screen IS covered now — the insets
                 * listener pushes the top inset live (MainActivity.publishTopInset); this
                 * pass remains the belt for a document that was not live at the change. */
                Utils.sendUiCommand(this, "setInsetTop",
                    MainActivity.TopInsetDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture));
                // ★ AND-45 (Session Y): the bottom rides the same chrome pass (page load, re-present,
                // OnAppearing); the LIVE keyboard edge is pushed by the insets listener itself.
                Utils.sendUiCommand(this, "setInsetBottom",
                    MainActivity.BottomInsetDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture));
                // ★ #926 (r-review MINOR-5): the sides ride the same chrome pass — a document built
                // between two live pushes (a staging Account, a spare) otherwise keeps its carrier.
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

        /* ————— "Load then move" (N1/N3 flicker, Damir 2026-07-09) ————————————————
         *
         * pushPageLoaded() keeps the user on the CURRENT screen while the incoming
         * page's WebView loads invisibly (staged inside the current page's Grid at
         * Opacity 0 / InputTransparent so it gets a handler and boots), and presents
         * the page only once its shell signals ixian:onload — so no blank, wrong-theme
         * or half-booted frame is ever shown. Timeout + any staging failure fall back
         * to a plain PushAsync (pre-fix behaviour, now behind the theme-matched
         * surface colour from loadPage, so the worst case is a themed frame).
         *
         * SECURITY (SECURITY.md §1): the staged page keeps its OWN WebView, its own
         * JS context and its own bridge handlers — nothing is merged into the host's
         * WebView and no JS bridge is shared; only the NATIVE view tree hosts it
         * temporarily (same containment as the desktop rightContent pattern, #177).
         * Coordination is C#-only. If staging is abandoned (user navigated away /
         * page cancelled itself), the staged page is Dispose()d — the hidden WebView
         * is torn down, never left alive in the background.
         */

        private class PreloadOp
        {
            public SpixiContentPage host;
            public SpixiContentPage target;
            public ContentView stage;
            public View targetContent;
            public Grid hostGrid;
            // Set when the staged page bails out (popPageAsync) AFTER the present was
            // already claimed (e.g. by the timeout): the present path honours it and
            // drops the page instead of showing a dead screen (audit M1).
            public volatile bool abandoned = false;
            // Round 3 (DECISIONS #225): overlay presentation. When true, present =
            // make the staged view VISIBLE in the host's Grid (no PushAsync, no
            // re-parent — nothing left that can repaint a WebView2 surface). tag
            // lets a new overlay REPLACE a same-tag one after it is shown (chat
            // switching); column pins the overlay to one grid column (desktop pane).
            public bool overlayMode = false;
            // #229: present as a MODAL push (the lock screen) instead of PushAsync/
            // overlay — staged the same way, presented via PushModalAsync on the root
            // nav so it covers everything (incl. overlays + pushed pages).
            public bool modalMode = false;
            public string? tag = null;
            public int column = -1;
            // Chained navigation (AppNew → AppDetails): the page to close/remove only
            // AFTER this one is visible — never a gap, never an orphaned overlay.
            public SpixiContentPage? replaces = null;
            // iOS-46 route (a) (#315): close PARKS this overlay (hidden, WebView kept
            // warm in the host grid) instead of disposing it — re-presented instantly
            // by representParkedOverlay. Set ONLY by HomePage's narrow-mode Account
            // push. Presentation-lifecycle only: the page keeps its own WebView/JS
            // context (§1/#221 unchanged) — parking changes WHEN it is torn down,
            // never what it can reach.
            public bool parkOnClose = false;
            /* ★ Batch C (#546) C3 — #533 ②: WARM AFTER FIRST PAINT. The op stages exactly
             * like any load-then-present push, but on load it is PARKED (hidden, WebView
             * alive, data pushed) instead of presented — the same slot parkOnClose fills,
             * so the next Account tap is representParkedOverlay's instant path from the
             * FIRST open on. Presentation-lifecycle only, like parkOnClose. */
            public bool parkOnLoad = false;
            /* ★★ V-19: what navigation this op IS, for the supersede dedupe. A second tap
             * on the SAME row must let the load finish rather than restart it; a tap on a
             * DIFFERENT row must win. null never matches null. */
            public string? navKey = null;
            /* ★★ Item 6 (Damir 2026-08-29) — PRESENT-FIRST.
             * `presentPreload` holds EVERY load-then-present navigation for a flat 120 ms
             * so the shell can paint the data its onload handler just pushed. That hold is
             * why nobody has ever seen the chat-info boot skeleton: the shell coalesces its
             * own pushes on a 120 ms timer too, so the panel finishes at ~120 ms and the
             * present fires at ~120 ms, and the page appears already filled.
             * A page that WANTS its skeleton seen asks for 0. Every other screen keeps the
             * 120 ms it has today — one report does not re-time the whole app. */
            public int revealDelayMs = 120;
            /* ★★ Session M — THE HOLD IS NOW A RACE, NOT A WAIT (the #766 generalisation).
             * `revealDelayMs` above is a guess at how long the shell needs; this is the
             * shell ANSWERING. presentPreload awaits whichever lands first, so the timer
             * becomes a BACKSTOP and the present fires on the shell's own paint.
             * ⚠ It can only ever present EARLIER — a shell that never signals waits exactly
             * the same 120 ms it waits today, which is what makes this safe to apply to
             * every load-then-present page at once instead of page by page.
             * RunContinuationsAsynchronously: the completion arrives on the WebView's
             * navigating callback, and a synchronous continuation would resume the present
             * on that callback's stack. */
            public readonly TaskCompletionSource<bool> painted =
                new TaskCompletionSource<bool>(TaskCreationOptions.RunContinuationsAsynchronously);
            /* ★★ Item 6: slide in from the trailing edge instead of appearing. The overlay
             * present is an opacity flip today; Damir asked for the slide, and it is also
             * the thing most likely to mask the skeleton-to-content change on its own. */
            public bool slideIn = false;
            /* ★ G-1 (session 2, #1116 (1)): Android only, the pre-warmed spare chat. At present the stage is shown at
             * once but with TRANSPARENT grounds, so the chats list under it stays on glass until the chat WebView has
             * drawn (PresentHold: the visual-state callback + one frame, capped); then the grounds come back and the
             * stage goes input-live. Replaces the #1101 0b(b) 0.01 pre-reveal, which ADDED blank frames (#1115). */
            public bool holdUntilDrawn = false;
            /* ★ S13 (#1277, Damir: chat → chat info → a group "dodgy and flashy"): a HELD chat → chat swap closes the old chat(s)
             * only at the hold's release (main thread), so the old chat stays on glass under the new one's transparent grounds
             * until the new chat has drawn — never the list, never a ground frame. Null = not a held swap. */
            public List<PreloadOp>? deferredStale = null;
            /* ★ S13 (#1277, #46 r2 #2): true while a held swap keeps this (old) chat on glass input-dead — its OWN hold release
             * must not make it input-live again under the new chat. Main thread. */
            public bool swappedOut = false;
            /* ★ S14 (#1282): the Developer "Overlay container: None" mode — this stage was born input-LIVE with no container and
             * its InputTransparent is never flipped (a flip would add / remove the WrapperView = re-parent the WebView). Android,
             * dev mode, non-held, non-parking overlays only. Main thread. */
            public bool inputFixed = false;
            public string containerWord = "";   // ★ S14 (#1282): clip | shadow | none (Android overlay stages), "" elsewhere — the [P1] present line
            /* ★ S14 (#1283): on a HELD chat → chat swap, the chat info that RIDES it — stays on glass (input-dead, swappedOut)
             * above the old chat and closes with it, instantly, when the new chat's grounds come back (settleRider). Taken
             * (nulled) by the one settle; `riderHook` keeps the reference for the close-hook bracket (closeOverlay). */
            public PreloadOp? rider = null;
            public PreloadOp? riderHook = null;
            /* ★ S14 (#1283): true on the rider while THIS op's onOverlayClosed runs — HomePage's "a closed chat closes its info
             * panes" (closeContactDetailsOverlays → removePage) then leaves the rider to settleRider. Main thread. */
            public bool keepThroughHook = false;
            /* ★ S10 #46 r1 M5: true while setHoldGrounds holds the grounds TRANSPARENT (main thread) — a theme sweep then leaves
             * them alone (recolourStagedGrounds); the release paints the CURRENT pageSurfaceColor anyway. */
            public bool groundsHeld = false;
            /* ★ S11 C2 (#1263, R1-m5): bumped by every hold of this stage (main thread) — a dev-switch action deferred by an
             * OLDER hold's release skips when a newer hold started (S11ChatRules.deferredOwns). */
            public int holdSeq = 0;
            /* ★ S16 (#1294 (c)): while a hold keeps this stage input-dead, a transparent input-consuming sibling just under it in
             * hostGrid (Android) — a tap in the ~250 ms no longer falls through to the chats list. Removed where the stage goes
             * input-live, on close, on swap-out, and by a backstop timer (dropHoldShield). Main thread. */
            public View? holdShield = null;
            public volatile bool closing = false;   // ★ L8: set at the top of closeOverlay
            // W7: the inset this stage was staged with (#245 rail strip for the Account
            // peer pane; zero for every other op). Remembered so a page opened FROM this
            // overlay can inherit the SAME geometry and cover its opener exactly —
            // getOverlayStageMargin(). Read under preloadLock, never off the stage's
            // Margin property (that would be a UI read from a background thread).
            public Thickness stageMargin = default;
            public long p1Start = P1Perf.now();   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: the open clock (reset at a spare attach)
            public void p1Mark() { p1Start = P1Perf.now(); }   // ★ P-1 (#1127) — TEMPORARY
            public bool p1FromSpare = false;   // ★ #1166 lever 4 probe — TEMPORARY: this op is a SPARE chat open (pushSpareChat took it)
            public void p1MarkSpare() { p1Start = P1Perf.now(); p1FromSpare = true; }   // ★ #1166 lever 4 probe — TEMPORARY: p1Mark + the spare flag
            private int done = 0;

            public PreloadOp(SpixiContentPage host, SpixiContentPage target, ContentView stage, View targetContent, Grid hostGrid)
            {
                this.host = host;
                this.target = target;
                this.stage = stage;
                this.targetContent = targetContent;
                this.hostGrid = hostGrid;
                /* ★★ Session M: hand the target its own paint gate. The page cannot look the
                 * op up when its signal arrives — `activePreload` may already hold a
                 * DIFFERENT navigation by then (`signalPreloadReady` tests `op.target == this`
                 * for the same reason), and the overlay stack is keyed by
                 * tag, not by which navigation is still holding. One reference, set HERE in
                 * the constructor — so every place an op is built (the page path, the modal
                 * path, Session P's pre-warm spare) inherits it — is the whole wiring.
                 * NOT cleared afterwards, deliberately: completing a TCS nobody awaits is a
                 * no-op, and a later push simply replaces the reference. A clear would need
                 * to happen on every present/abandon/cancel path — five more places to get
                 * wrong for no behaviour. */
                target.pendingPaint = painted;
            }

            public bool tryFinish()
            {
                return Interlocked.Exchange(ref done, 1) == 0;
            }
        }

        /* ★★ Session M — the paint gate of the navigation that is currently holding for
         * THIS page, or null when nothing is holding for it. Written only by the PreloadOp
         * constructor; completed only by onPaintedSignal below. */
        private volatile TaskCompletionSource<bool>? pendingPaint = null;

        /** ★★ Session M — the shell reports its first committed paint (`ixian:painted`).
         *
         *  Base behaviour: end the load-then-present hold for this page early (see
         *  PreloadOp.painted). A page with nothing holding for it — presented already, or
         *  never staged — has a null gate and this is a no-op, which is what makes it safe
         *  to accept from every shell in `onNavigatingGlobal`.
         *
         *  ⚠ Mini-apps are excluded TWICE. The caller in `onNavigatingGlobal` tests
         *  `hasGeneratedContent`, and `MiniAppPage` is also never pushed through
         *  `pushPageLoaded`, so it holds no gate to complete. The verb carries no argument
         *  and cannot be replayed to any effect (TrySetResult, once).
         *
         *  SingleChatPage overrides this — it asks for `revealDelayMs: 0` and drives its own
         *  arm/latch pair with a 400 ms backstop (#764), a mechanism this one deliberately
         *  does not have because it never needs one: it can only shorten an existing wait. */
        protected virtual void onPaintedSignal()
        {
            TaskCompletionSource<bool>? gate = pendingPaint;
            if (gate != null)
            {
                gate.TrySetResult(true);
            }
            /* ★ S11 C (#1262) 10-FLASH candidate: a hold waiting for THIS page's paint answer (the `paintAck` push it sent
             * when the stage went on glass) hears it here. Null = nothing waiting (every other page, every other time). */
            Action? ack = holdPaintAck;
            if (ack != null)
            {
                try { ack(); } catch (Exception) { }
            }
        }

        /** ★ S11 C (#1262) 10-FLASH candidate: set by the Android hold (PaintHold) while it waits for this page's
         *  `ixian:painted` answer; cleared when the hold ends. Main thread (the navigating callback + the frame loop). */
        internal volatile Action? holdPaintAck = null;

        private static readonly object preloadLock = new object();
        private static PreloadOp? activePreload = null;
        /* ★ #1132 lever 5 · #46 r2 R2-N5: bumped (under preloadLock) by every navigation that takes the staging slot — a
           pushPageLoaded that is not the background warm park, a pushModalLoaded, a spare take — and by a
           cancel that does not re-run (the user / the app left). A posted cold re-run (cancelTakenWarmingSpare) stands only
           while it is unchanged (OpenPerfRules.coldRerunStands). */
        private static long navSeq = 0;
#if MACCATALYST
        private static double lastMacTitlebarInset = -2;   // ★ #993 (M6): the diagnostic above logs on change (-1 = "not in a window" is a real value)

        /* ★★ B2 (office walk #1084): how far `view` reaches UP INTO the window's title-bar inset —
         * window.SafeAreaInsets.Top minus the view's top edge in window coordinates, never below 0.
         * -1 when the view is not in a window (staged off-screen): the caller must not guess. One
         * helper for the shells' --safe-top push and the call card's placement (CallPage), so the
         * two can never disagree about where the app's content starts. */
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

        /* ★★ #46 loop MAJOR-3 on #507 — THE LOCK STAGING WINDOW OPENS BEFORE `activePreload`.
         * `pushModalLoaded` sets `preloadPending` and THEN marshals the staging block. That
         * block runs on the NEXT dispatcher turn. For that whole turn `isLockStaging()` read
         * `activePreload` only and answered FALSE, `modalOverlayOp` was null, and
         * `ModalStack.Count` was 0. So `App.lockOnIdle` and `CallPage.lockUp()` both saw "no
         * lock anywhere" and were free to present OVER a lock that was already on its way up.
         * On the idle path that put a settings authorise lock — Cancel and all — above the
         * app lock. This stamp closes the turn.
         * ⚠ THE STAMP IS BOUNDED BY TIME AS WELL AS BY THE CLEARS. `preloadPending` is a
         * field the ordinary page preload shares, and a marshalled block that never ran
         * would otherwise latch `isLockStaging()` TRUE for the rest of the session — which
         * kills the idle lock and the call surface together. Every exit from
         * `pushModalLoaded` clears the flag; the age check is the belt behind that. */
        private static bool lockPreloadPending = false;
        // ★ S16 #46 r1 (R1-n1): MONOTONIC — Environment.TickCount64 (ms) at the reservation; a wall-clock jump (DST, NTP,
        // a user clock change) can no longer shorten or stretch the staging window. Read only as an age, here and in pushPageLoaded.
        private static long lockPreloadPendingAt = 0;
        private const double LOCK_PRELOAD_PENDING_MAX_SECONDS = 5;

        /* ————— Overlay navigation (round 3, DECISIONS #225) ——————————————————
         * WinUI repaints a WebView2's composition surface whenever the view is
         * (re)attached to the tree — a pushed page presenting, a pop re-attaching
         * the page below, a pane re-host — painting a transient blank frame even
         * when the document inside is fully rendered. Push/pop navigation
         * therefore flickers STRUCTURALLY. Fix: redesigned screens are not pushed
         * at all. They load invisibly inside the HOST page's Grid (the round-1
         * staging) and are then simply made VISIBLE — attached once, shown once —
         * and on close they are removed + Disposed while the screen below was
         * never detached. HomePage registers itself as the host; when the host is
         * NOT the top of the native stack (a legacy page is pushed above it), the
         * machinery falls back to the round-1 load-then-PushAsync presentation.
         *
         * SECURITY (SECURITY.md §1 / DECISIONS #221): each overlay keeps its OWN
         * WebView, JS context and bridge — the native Grid hosts N isolated
         * WebViews; nothing is merged into a shared document, coordination stays
         * C#-only. This is the sanctioned #221 model, NOT the rejected #220
         * single-host-WebView. Legacy/native flows (wallet money pages, scan,
         * lock, mini-apps) keep their NavigationPage pushes — untouched. */

        private static SpixiContentPage? overlayHost = null;
        private static readonly List<PreloadOp> overlayStack = new List<PreloadOp>();

        // #230: a modal-mode op (the LOCK) that was SHOWN IN PLACE instead of pushed —
        // kept out of overlayStack on purpose (closeTopOverlay/back must never close a
        // lock; it closes ONLY via closeModalOverlay from the lock's own auth paths).
        private static PreloadOp? modalOverlayOp = null;

        // iOS-46 route (a) (#315): the ONE parked (closed-but-warm) overlay. Kept out
        // of overlayStack on purpose — a parked page is CLOSED for every consumer
        // (getOverlayPages, closeTopOverlay, back handling, exit sweeps); only
        // representParkedOverlay resurrects it. Single slot: only the narrow-mode
        // Account uses parking today, and one warm ~settings WebView is the costed
        // memory dial (iOS-46 (a): "hold one warm instance").
        private static PreloadOp? parkedOverlay = null;

        /* ————— #438 PRIVACY SHIELD ————————————————————————————————————————————
         * ★ THE DEFECT IT CLOSES. With the app lock ON, returning to Spixi painted the
         * FULL CHATS LIST for about a second before the lock appeared. It is not the
         * cold-start path (App.xaml.cs makes LockPage the NavigationPage root there) —
         * it is the RESUME path, and it is the COST of #229's load-then-present: the
         * lock's WebView is staged HIDDEN on the current page and the modal is pushed
         * only once lock.html signals ready, so for that whole window the page
         * underneath is what is on screen. #229 removed the lock's own boot flicker and
         * silently bought this with it.
         *
         * ⚠ DO NOT "fix" this by reverting to a plain modal push — that re-opens the
         * flicker and trades one defect for the other (#423). The shape that gets both
         * is a synchronous opaque cover: shield first, stage behind it, present.
         *
         * The colour is the lock's own ground (#13171b, fixed dark in BOTH themes per
         * N73/#203), so the cover reads as the lock arriving rather than as a glitch.
         *
         * INPUT: the shield is NOT input-transparent — it swallows taps for its whole
         * lifetime, which is a superset of the staging freeze pushModalLoaded already
         * applies.
         *
         * Z-ORDER: above the native call surface (Z_CALL_SURFACE) and below the lock's
         * own stage (Z_CALL_SURFACE * 2). A ring showing the caller's name and photo is
         * content too — #272 ruled the lock outranks the call surface, and the shield
         * inherits that ruling. */
        private const string PRIVACY_SHIELD_COLOR = "#13171b";
        private static readonly List<(Grid grid, ContentView view)> privacyShields = new List<(Grid, ContentView)>();

        // Generation guard. OnSleep arms the safety release and a delayed continuation
        // does not run while the app is backgrounded — so a long background can land its
        // callback JUST AFTER OnResume re-armed the shield and tear down the live one.
        // Every arm bumps the generation; a callback that does not match is stale.
        private static int privacyShieldGeneration = 0;
        // true when the shield was raised for a RESUME lock (a lock is expected to
        // present); false for the OnSleep cover, which is meant to sit for the whole
        // background and whose safety release is not a diagnosis.
        private static bool privacyShieldForeground = false;
        /* ★ #46 loop MINOR m5 on #507: how many times the drop below has PUT AN ENTRY BACK
         * and armed a fresh belt for it. A cover that refuses to leave the tree must be
         * retried, but the retry must not run for the life of the process — a Remove that
         * throws every time would log and re-arm every 8 s for ever. Reset when a new cover
         * is raised, so the budget is per cover cycle, not per process. */
        private static int privacyShieldPutBacks = 0;
        private const int PRIVACY_SHIELD_MAX_PUT_BACKS = 3;

        /** Cover every visible surface, synchronously. ADDITIVE — safe to call again. */
        public static void showPrivacyShield(bool expectingLock = false)
        {
            if (expectingLock) privacyShieldForeground = true;
            privacyShieldPutBacks = 0;   // ★ #46 loop MINOR m5 on #507: a new cover cycle
            try
            {
                /* ★ Audit MAJOR-3: this used to EARLY-RETURN once anything was shielded,
                 * so it never covered a surface created AFTER the first call. The real
                 * case: OnSleep shields, a call RINGS while the app is backgrounded and
                 * takes CallPage's modal fallback (which lands on the ModalStack, above
                 * the page-tree grids the shield lives in), and OnResume's lock branch
                 * then added nothing — the caller's nickname and photo were on screen on
                 * an unauthenticated device. It is additive now: re-scan every time and
                 * shield any grid that is not already covered. */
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
                    /* ★ break-my-verdict MAJOR-2: NEVER cover a lock. The ModalStack walk
                     * above reaches a modally-presented LockPage, whose Content is a Grid
                     * like any other — so the shield landed ON TOP of the password field
                     * and the user saw a blank screen with no way in. */
                    if (page is LockPage) continue;
                    Grid? grid = (page as ContentPage)?.Content as Grid;
                    if (grid == null) continue;
                    if (privacyShields.Exists(sh => sh.grid == grid)) continue;   // already covered
                    ContentView view = new ContentView
                    {
                        BackgroundColor = Color.FromArgb(PRIVACY_SHIELD_COLOR),
                        Opacity = 1,
                        InputTransparent = false,
                        CascadeInputTransparent = false,   // audit NIT-16: same contract as the lock stage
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
                    /* Only a cover raised FOR A LOCK means "the lock never presented"
                     * (audit MINOR-7: a log line that lies is worse than no log line). */
                    if (privacyShieldForeground)
                    {
                        Logging.warn("Privacy shield safety release — the lock never presented.");
                    }
                    hidePrivacyShield();
                });
            });
        }

        /** ★ #505: is anything covered right now? Read by App.sweepStrandedCover, the
         *  escape hatch for W-4.6 — an opaque, input-swallowing cover left over an
         *  UNLOCKED app is a black window with no way in, and it is exactly what this
         *  object looks like from the outside.
         *
         *  ★ #46 loop MINOR m2 on #507, CORRECTED IN ROUND 2. This walks the VIEW TREE for
         *  every entry the bookkeeping list holds. It used to return `privacyShields.Count
         *  > 0`.
         *
         *  ⚠ READ THE LIMIT, BECAUSE ROUND 1'S DOCBLOCK OVERCLAIMED. The walk can only see
         *  covers the LIST still knows about. `hidePrivacyShield` clears the list BEFORE the
         *  removal runs, so a cover that survives that removal is invisible here unless the
         *  drop puts its entry back. The drop does exactly that, and it now checks the TREE
         *  rather than trusting a thrown exception — see `hidePrivacyShield`. The two halves
         *  together are what make this method true; this half alone is not enough.
         *
         *  ⚠ The Clear() was deliberately NOT moved into the drop. `showPrivacyShield` skips
         *  any grid the list already reports as covered, so an entry that is still listed
         *  while the drop is queued to remove it would make a re-cover a no-op — the app
         *  would end up UNCOVERED at the moment it asked to be covered. Trading a diagnostic
         *  gap for a real exposure is the wrong direction.
         *
         *  ★ The reverse error is a defect too: a list entry whose view has already left the
         *  tree is not a cover, and reporting one made the hatch log a stranded-cover
         *  diagnosis that was false. The walk fixes that half outright. */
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
                /* A read must never throw into the escape hatch. Fall back to the old
                 * bookkeeping answer, which is the best information left. */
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
            /* Removing a child is a UI operation. Every caller today is already on the
             * main thread (the App lifecycle, onUnlock, and the two present paths, which
             * run inside BeginInvokeOnMainThread) — but a biometric callback is the kind
             * of thing that arrives on a platform thread, and a throw here would strand
             * the cover until the safety release. Marshal only when we have to: an
             * unconditional BeginInvoke defers to the next loop turn even when already on
             * the main thread, which could reorder a hide/show pair. */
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
                    /* ★ #46 loop MINOR m2 on #507, ROUND 2: ASK THE TREE, DO NOT TRUST THE
                     * THROW. Round 1 put the entry back only when Remove threw. Remove can
                     * also return quietly and leave the child in place, and that case left
                     * the app covered while the escape hatch was told nothing covers it —
                     * the one state the hatch exists to repair, made invisible to it. */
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
                /* ★ #46 loop MINOR m5 on #507: ARM A BELT FOR THE PUT-BACK. hidePrivacyShield
                 * bumped privacyShieldGeneration on entry, which killed the 8 s release that
                 * was watching this cover. Without a fresh arm the re-added entry sits in the
                 * list with nothing scheduled to try again. The budget bounds the retry: a
                 * Remove that fails for ever must not log and re-arm for ever. */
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

        /** iOS-46 (a) (#315): re-present the parked overlay in place — the warm-instance
         *  fast path (no construction, no WebView boot, no data re-flush). Fail-closed
         *  guards, in order:
         *    · #230: NEVER present anything while a lock is shown in place;
         *    · overlay mode must hold (host registered AND top of the native stack);
         *    · no other overlay may be open — the parked stage kept its old position
         *      in the host grid's children, so presenting it under a newer stage would
         *      layer it INVISIBLY (mobile Account taps always come from the bare home
         *      shell, so this guard is theoretical there — but it makes the fallback
         *      the fresh-construct path, never a broken present).
         *  Returns false when any guard fails; the caller then builds a fresh page
         *  (and should disposeParkedOverlay() first to avoid two live instances). */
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
                    return false;   // #230 fail-closed: lock is up
                }
                bool overlayModeHolds = overlayHost != null
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == overlayHost
                    && op.host == overlayHost;
                if (!overlayModeHolds || overlayStack.Count > 0)
                {
                    return false;
                }
                parkedOverlay = null;
                /* ★ L8: a resurrected op is NOT closing any more. Left set, its next
                 * slide-in would permanently skip the TranslationX reset in its `finally`.
                 * Unreachable today (only the Account pane parks, and it never slides), but
                 * this row's own selling point is that a future surface opting into the
                 * slide gets the mirror for free — it must get the reset for free too. */
                op.closing = false;
                overlayStack.Add(op);
                op.p1Mark();   // ★ P-1 (#1127) — TEMPORARY: a re-present's open clock starts here
            }
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    // #46 r1 MAJOR-1: the shell's single-fire exit latch (#199) was
                    // designed for a page that DIES on pop — a re-presented document
                    // still has `exiting = true` and would suppress every render AND
                    // every exit verb (a frozen Account with no back arrow left).
                    // The reopen push resets the latch + repaints; it lands in the
                    // WebView's queue BEFORE the stage becomes visible/interactive.
                    // (★ Session I: the [PAINTDIAG] re-present stamp that sat here retired with
                    // its set — #731 measured the way-back clean, 9→4 ms.)
                    // ★ S2 (Session AD): a page's own re-present pushes (SettingsPage: the backup
                    // stamp) go out BEFORE the shell's onRepresented, so the re-render that
                    // onRepresented triggers already reads the fresh value.
                    try { op.target.onRepresentedNative(); }
                    catch (Exception ex) { Logging.warn("onRepresentedNative: " + ex.GetType().Name); }
                    Utils.sendUiCommand(op.target, "onRepresented");
                    /* ★ #46 A3: input-DEAD through the reveal on this path too — `revealStage`
                     * clears it when the animation settles (or immediately, when there is no
                     * animation). The parked Account pane does not slide today (`peerTab`
                     * excludes tag "settings"), so it takes revealStage's no-slide branch and
                     * is input-live in the same frame it becomes visible — but the flag is set
                     * here so a future parked surface that DOES opt into the slide inherits the
                     * guard for free, exactly as L8/L9 arranged for the translation reset.
                     * REVERSAL: setting this back to `false` before `revealStage` (what it was)
                     * re-opens the 1-2 frame window in which the incoming stage is hit-testable
                     * at ~0 opacity over most of the screen. The fresh-present path carries the
                     * same flag; the two must move together, and ALL THREE clears must survive
                     * or the stage goes permanently input-dead — a worse bug than the tap this
                     * prevents. ⚠ r3 R3-6: THREE, not two. This used to name "revealStage's
                     * no-slide branch, slideStageIn's finally", which was the whole set until
                     * r2 R2-2 added `liftStageInput` — and that one is now the clear that
                     * MATTERS on the sliding path (SlideInputDeadMs = 32 ms), with the
                     * `finally` demoted to the belt behind it. The set is: revealStage's
                     * no-slide branch (immediate), liftStageInput (32 ms), slideStageIn's
                     * `finally` (on completion AND on abort). */
                    op.stage.InputTransparent = true;
                    /* ★ L9 (#707): a re-presented parked overlay (the mobile Account pane,
                     * #315) is a subscreen like any other — it takes the same slide the
                     * fresh present takes, through the same helper, so the two paths cannot
                     * drift. L8 already cleared `op.closing` above so the `finally` reset
                     * inside slideStageIn works on the resurrected op. */
                    revealStage(op);
                    p1Present(op, true);   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: the parked re-present
                    /* ★ #1040 (Damir 2026-09-29, Android screenshots): the RE-PRESENT path never
                     * ran a chrome pass. A fresh overlay present gets one while it LOADS
                     * (checkIfPageLoaded → applyPlatformPageChrome, the page is about to be shown);
                     * a parked page loaded long ago, so the status-bar glyphs kept the PREVIOUS
                     * screen's answer —
                     * from the Wallet hero that is LIGHT glyphs, over the light Account topbar: the
                     * clock and battery all but vanished on Account, Notifications, Contributors,
                     * How to use and Chat appearance (all one parked page). The pass is the same
                     * one the fresh path runs; on Android it repaints the ONE process-wide bar pair
                     * from this page's own surface, which is right because this page is now the
                     * visible one. */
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
                    // Mirror the overlay-present refresh (#225 present path): overlays
                    // never get OnAppearing, and this page skipped onLoad entirely.
                    try
                    {
                        UIHelpers.refreshAppRequests = true;
#if IOS
                        op.target.attachKeyboardInsetObserver();   // idempotent (#303)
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
                    // Present failed structurally — tear the warm page down so the NEXT
                    // Account tap takes the fresh-construct path instead of wedging.
                    // #46 r1 NIT-1: full teardown convention (stage out of the grid,
                    // content reattached) — a bare Dispose leaked the stage child.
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

        /* ═══ ★★ THE PRE-WARMED BLANK CHAT — Session P (#780, docs/prewarm-chat-spec.md) ═══
         *
         * WHAT IT IS. A SingleChatPage with NO friend, its WebView staged hidden in the host
         * grid and its shell booted, waiting for a tap. #796 measured the open on the phone:
         * WebView creation (72–79 ms) + document parse (102–109 ms) = ~180 ms of a ~315 ms
         * median, and both happen BEFORE any conversation data exists. The spare does that
         * work while the user is still on the chats list. On tap, HomePage.onChat attaches
         * the friend (`SingleChatPage.attach`) and this class presents the SAME stage through
         * the SAME overlay path a fresh chat takes (`presentPreload`, tag "chat").
         *
         * WHAT IT IS NOT. Not the retained warm WebView (#779, parked with the lead): the
         * spare has never held a conversation, is used ONCE, and closes exactly like every
         * chat today (`closeOverlay` disposes it — the "chat" op never carries parkOnClose).
         * Not the Account park slot either: `parkedOverlay` is the narrow-mode Account, and
         * the two must never compete, so the spare has its own slot below.
         *
         * WHERE IT IS ENUMERATED: NOWHERE. While it warms and while it waits, the spare is in
         * no collection — not `activePreload` (so it never blocks a user navigation, a lock
         * stage or the Account warm), not `overlayStack` (so back, the UI tick, the tag
         * sweep and `getOverlayPages` never see it), not `parkedOverlay`. It becomes
         * `activePreload` only inside `pushSpareChat`, in the take just BEFORE the friend is
         * attached (a null friend matches no lookup in that gap), so `Utils.getChatPage(friend)`
         * routes live messages to it for the ~100 ms push window exactly as it does for a
         * fresh staged chat. The belts behind that structure:
         * `Utils.getChatPages` and `UIHelpers.getLiveShellPages` both skip a SingleChatPage
         * whose friend is null (spec §3, last row), so a sweep that reaches one anyway
         * cannot NRE on `p.friend.walletAddress`.
         *
         * WHEN IT IS DROPPED. `dropSpareChat` runs on every theme and language flip and on
         * reloadAllPages (a parked document is one theme behind — the #315 lesson), on a
         * dev-mode toggle (a baked carrier), on Node.onLowMemory, on App.OnSleep on mobile,
         * on HomePage.stop (delete account, shutdown), on a host re-registration, after 6 s
         * without a boot, and when a tap refuses it for one of the five words `pushSpareChat`
         * can decide (warming · lock · staging · host · order). An attach that THREW takes a
         * different route to the same end: the slot was already emptied by the take, so
         * `cancelPreload` disposes the page. The drop costs nothing but the speed-up.
         *
         * STATE. (none) → WARMING (stage added, WebView loading) → READY (the page reports
         * `spareShellBooted`: its `ixian:onload` arrived with friend == null) → taken by
         * `pushSpareChat` → IN USE (activePreload, then overlayStack) → closed → disposed.
         * A 6 s warm timeout drops a spare whose shell never boots.
         *
         * Z-ORDER. The stage is added to the host grid at WARM time. Anything added AFTER it
         * paints above it. `pushSpareChat` therefore refuses (falls back to today's path)
         * when any OPEN overlay stage sits after the spare's stage in the grid's Children —
         * presenting under a newer stage would layer the conversation invisibly (generalised
         * from `representParkedOverlay`, which refuses on ANY open overlay). Hidden stages
         * (the parked Account) do not count: they are invisible and input-transparent.
         *
         * SECURITY (SECURITY.md §1 / #221): the spare is its own WebView with its own JS
         * context, exactly like every staged chat; no JS is shared, coordination is C#.
         * The blank document receives no push until attach (nothing enumerates it) except
         * `setInsetTop` from its own base class on Android (a number, page-local), and
         * `SingleChatPage.onNavigating` drops every verb but `ixian:onload` while blank. */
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

        /* ★ perfb1 P-11 (SpixiFlags.SpareRearm): a drop whose word re-arms (SpareRearmRules.rearmsAfterDrop) leaves the
         * spare ARMED; HomePage takes it at the next chats flush (takeSpareRearm → trigger B's latch is released → the
         * +1800 ms warm through the same funnel). `stop` / `lowmem` cancel it. Both bools under preloadLock. */
        private static bool spareRearmPending = false;
        private static bool spareRearmFlushAsked = false;

        /** HomePage's 2 s tick: true = raise ONE chats flush for a pending re-arm (never while a lock is up or staging,
         *  never in the background — #46 r1 A-3 / S-6). isLockStaging takes preloadLock too: the same Monitor, re-entered. */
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
         *  staging, never in the background — #46 r1 A-3 / S-6: a take there would be lost to the `why=background`
         *  refusal; it waits for the next resume). A refused take clears the one flush ask (#46 r1 A-4), so the tick asks
         *  again once the lock / the background is gone. */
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

        /* ★ perfb1 P-12 (SpixiFlags.WarmOnIdle): on Android a hidden WebView boots only after WarmIdleRules.QuietMs
         * without a touch (all WebViews share ONE renderer thread there). Main thread only. */
        private static bool spareIdleRecheckPending = false;   // at most ONE pending re-check of the spare
#if ANDROID
        /* ★ #46 r1 A-1: the time (Environment.TickCount64) of the last hidden boot that passed the gate — ONE stamp for BOTH
         * waiters (HomePage's Account warm loop, spareWaitsForInputIdle below), so the gate serialises them
         * (WarmIdleRules.StaggerMs): both count the quiet time from the same touch stamp and would otherwise be due at the
         * same instant. 0 = none yet. Written only by markHiddenBoot, only with the gate on. MAIN THREAD ONLY, and that is
         * what makes check-and-stamp atomic: each waiter asks inputIdleWaitMs and stamps in ONE main-thread turn with no
         * await between — the Account loop's continuation runs on the main thread (it constructs `new SettingsPage()` there,
         * as the code before perfb1 already did), the spare's check runs inside warmSpareChat (main thread only; its
         * re-check is posted through MainThread.BeginInvokeOnMainThread). */
        private static long lastHiddenBootMs = 0;
#endif

        /** ms until a hidden boot may start (0 = now): the input has been idle for WarmIdleRules.QuietMs AND the last
         *  hidden boot that passed the gate is WarmIdleRules.StaggerMs old (the larger wait counts). Android with the switch
         *  ON only; every other platform and the switch OFF answer 0 (today's timers, unchanged). Main thread (both stamps
         *  are written there). */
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

        /** ★ #46 r1 A-1: a hidden boot passed the gate NOW — stamp it, in the same main-thread turn as the gate's 0, so the
         *  other waiter staggers behind it. Gate off (switch off, not Android) → nothing: no stagger logic runs. */
        public static void markHiddenBoot()
        {
#if ANDROID
            if (inputIdleGates())
            {
                lastHiddenBootMs = Environment.TickCount64;
            }
#endif
        }

        /** warmSpareChat's first step. True = not idle yet (or the last hidden boot is under WarmIdleRules.StaggerMs old,
         *  #46 r1 A-1): ONE re-check is posted (coalesced) after the remaining time and re-enters the host's warm path
         *  (onSpareIdleRecheck), so every refusal runs again then. False = go on, and the boot is stamped in this turn. A
         *  wait, never a way around a refusal. */
        private bool spareWaitsForInputIdle()
        {
            long waitMs = inputIdleWaitMs();
            if (waitMs <= 0)
            {
                // ★ #46 r2 R2-6: stamped BEFORE warmSpareChat's refusals — a refused warm can delay the Account warm by up to 900 ms, once (one stamp per trigger)
                markHiddenBoot();   // ★ #46 r1 A-1: the same turn as the 0 — the Account warm now staggers behind this boot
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

        /** Stage a BLANK SingleChatPage hidden in THIS host's grid and let its shell boot.
         *  Main thread only (the page is constructed here). `column` is the column a chat
         *  would take NOW (wide → 1, narrow → -1), so the spare is staged where it will
         *  present and the attach does not resize the WebView (the mode is re-checked at
         *  attach and re-homed only if it changed). Fail-closed guards, all of which return
         *  false with nothing warmed and ONE fixed-word `[CDPERF] chat warm refused why=`
         *  line (a capture must be able to say why no spare existed). BEFORE construction:
         *  a spare already exists (`exists`) · a lock is shown in place (`lock`) · overlay
         *  mode does not hold — this page is not the registered host at the top of the
         *  native stack (`host`) · a reservation is in its one-turn window (`staging`,
         *  `preloadPending` — a chat, a lock or a pane before its op exists) · a conversation
         *  is open or staging (`chat`) · no host grid (`grid`). AFTER construction, the page
         *  is Disposed and refused: no content (`content`) · a second warm claimed the slot
         *  first (`race`). */
        public bool warmSpareChat(Func<SingleChatPage> make, int column)
        {
            if (spareWaitsForInputIdle())   // ★ perfb1 P-12: the idle wait FIRST; its re-check runs every refusal below again
            {
                return false;
            }
            string? refused = null;
            bool besideChatPlacement = spareMayWarmBesideOpenChat(column);   // ★ #1132 lever 3 (main thread: reads the host's layout)
            lock (preloadLock)
            {
                if (spareChatOp != null) refused = "exists";
                else if (lockCoverWaits() || modalOverlayOp != null) refused = "lock";
                else if (!(overlayHost == this
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == this)) refused = "host";
                else if (preloadPending) refused = "staging";   // a reservation (chat, lock, pane) in its one-turn window
                else if (OpenPerfRules.warmBesideOpenChat(besideChatPlacement, activePreload != null && activePreload.target is SingleChatPage))
                {
                    // ★ #1132 lever 3: desktop, wide — warm BESIDE the open conversation (it never closes on a switch, so the
                    // after-close warm never fires there). One spare (`exists` above), its own WebView, used once (§1).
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
                Logging.info("[CDPERF] chat warm refused why=" + refused);   // ★ Session P [CDPERF] — TEMPORARY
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
                Logging.info("[CDPERF] chat warm refused why=content");   // ★ Session P [CDPERF] — TEMPORARY
                return false;
            }
            ContentView stage = new ContentView
            {
                Opacity = 0,
                InputTransparent = true,
                CascadeInputTransparent = true,
                BackgroundColor = target.pageSurfaceColor,   // #248: themed resize backing, like every stage
            };
            PreloadOp op = new PreloadOp(this, target, stage, targetContent, hostGrid);
            op.overlayMode = true;          // the SAME presentation a fresh chat takes (presentPreload's overlay branch)
            op.tag = "chat";                // the same tag → the same-tag sweep, the same close-audit
            op.column = column;             // staged where it will present; re-homed at attach only if the mode changed
            op.revealDelayMs = 0;           // the chat presents on its own painted signal (Session K)
            op.slideIn = false;             // #735①: the conversation never slides
#if ANDROID
            op.holdUntilDrawn = true;       // ★ G-1: see PreloadOp.holdUntilDrawn
            /* ★ #1101 0b(b), the second candidate cause: the #1095 mechanism (MAUI ViewExtensions.NeedsContainer) — a view
             * whose InputTransparent flips gets a WrapperView container added / removed, which RE-PARENTS the WebView inside;
             * revealStage flips it at the very frame of the present. A zero-size, zero-opacity shadow from birth makes the
             * container permanent (the CallPage stage's recipe), so the flip no longer detaches the WebView. Draws nothing.
             * ★ S14 (#1282): the permanent container is now a CLIP, not the zero shadow — see applyStageContainer. */
            op.containerWord = applyStageContainer(stage, true);
            /* ★ S13 (12-FLASH, launch blocker): the zero shadow keeps the STAGE's container, but CascadeInputTransparent = true
             * still flipped the chat WEBVIEW's own InputTransparent at every reveal / release / close — and on Android MAUI gives a
             * view with InputTransparent a WrapperView (ViewExtensions.NeedsContainer), so each flip RE-PARENTED the WebView
             * (WrapperView.RemoveContainer: RemoveView + AddView = detach + attach): Chromium dropped its frame and re-rastered =
             * the chat → blank → chat blink of walks #1255 / #1266 / #1270. No cascade: the stage's permanent WrapperView alone
             * blocks touch while it is input-dead (WrapperView.DispatchTouchEvent returns false), the WebView's flag never changes.
             * Mechanism: docs/s13-flash-mechanism.md. */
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
                        Logging.info("[CDPERF] chat warm refused why=race");   // ★ Session P [CDPERF] — TEMPORARY
                        return false;
                    }
                    spareChatOp = op;
                }
                hostGrid.Children.Add(stage);   // WebView gets a handler → starts loading
#if ANDROID
                stage.Handler?.UpdateValue(nameof(IView.Opacity));   // ★ #1101 0b(b) (the #1095 rule): the initial 0 onto the permanent wrapper too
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
            Logging.info("[CDPERF] chat warm start");   // ★ Session P [CDPERF] — TEMPORARY, retire with the set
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

        /** ★ #1132 lever 3: may a spare warm in `column` while a conversation is OPEN (never while one is staging)? The
         *  host answers from its own layout (HomePage: desktop + wide); every other page keeps the `chat` refusal. */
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

        /** Dispose the spare (WARMING or READY). Safe when none. `why` is a fixed word for
         *  the log; it never carries user data. */
        public static void dropSpareChat(string why)
        {
            PreloadOp? op;
            lock (preloadLock)
            {
                if (SpareRearmRules.rearmsAfterDrop(SpixiFlags.SpareRearm, why))   // ★ perfb1 P-11: armed again at the next chats flush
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
            cancelTakenWarmingSpare(why);   // ★ #1132 lever 5: a spare TAKEN while warming left the slot — same reasons (theme · language · sleep · host …), same drop; `why` decides the cold re-run (OpenPerfRules.takenClaimRetries)
            if (op == null)
            {
                return;
            }
            Logging.info("[CDPERF] chat warm drop why=" + why);   // ★ Session P [CDPERF] — TEMPORARY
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

        /* ═══ ★ perfb1 P-11 switch 2 (SpixiFlags.SpareKeepShortSleep, opt-in; Android only) — KEEP THE SPARE OVER A SHORT SLEEP ═══
         * docs/perfb1-spare-drop-reason.md. App.OnSleep keeps a READY spare in its slot (no chat staging, app lock off, no lock
         * up) instead of dropping it; from then it is UNPROVEN and pushSpareChat treats it as no spare (dropped, cold path).
         * App.OnResume: the limit first (SpareKeepRules.LimitMs), then the proof, POSTED so that it runs after OnResume's lock
         * decisions: `document.readyState` evaluated on the spare's OWN WebView (checkIfPageLoaded's expression) — "complete"
         * within SpareKeepRules.ProofDeadlineMs → Proven (a normal READY spare); anything else → dropSpareChat("sleep"). Only
         * the answer sets Proven; the timers only drop (L157). The spare stays in spareChatOp, so every existing drop (theme ·
         * language · reload · lowmem · stop · host …) still drops it. The proof reads one DOM state word and writes nothing; the
         * spare holds no chat (SECURITY.md §1). State under preloadLock; a stale spareKeepOp (the op left the slot) = not kept. */
#if ANDROID
        private static PreloadOp? spareKeepOp = null;
        private static int spareKeepState = SpareKeepRules.None;
        private static long spareKeepAtTick = 0;
        private static DateTime spareKeepAtUtc = DateTime.MinValue;
        private static long spareKeepProofSeq = 0;

        /** App.OnSleep (Android, switch ON): true = the READY spare is KEPT (unproven); false = the caller drops it as today. */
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
            /* ★ #46 r1 A-2: a REAL post. App.OnResume is the main thread, and MainThread.BeginInvokeOnMainThread runs the action
             * INLINE there (MainActivity.cs, the F3 docblock above OnPostResume) — the proof would start at the top of
             * OnResume, before its lock decisions, with its deadline counting through the busiest moment. Through the pool
             * first (Task.Run, already used in this file), the main-thread post is real: the proof runs after OnResume's turn. */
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
                    return false;   // not a kept spare: today's path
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

        /** The ONE drop of a kept spare (`sleep`, the word of today's drop at sleep). Marks it Dropped first (never claimable
         *  in between), drops it only while it is still the kept spare in the slot, then forgets it. */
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
        /** Switch 2 is Android only: no spare is ever kept elsewhere. */
        private static bool dropSpareIfKeptUnproven()
        {
            return false;
        }
#endif

        /** Take the spare for a conversation and present it. Main thread only (the caller
         *  is HomePage.onChat's marshalled body). Returns null when the spare was attached
         *  and its present is armed; otherwise a fixed-word refusal (see SPARE_WHY_*) and
         *  the caller takes today's `pushPageLoaded(new SingleChatPage(...))` path. Every
         *  refusal that HAD a spare drops it (an empty slot answers `none` and returns), so
         *  there are never two chat WebViews for one tap.
         *
         *  Order of checks, all under the preload lock: a spare exists · it is READY (★ #1132 lever 5: or WARMING —
         *  taken the same way, attached at its own onload by attachSpareOnBoot) · no
         *  lock is shown in place · nothing else is staging — EXCEPT the Account's background
         *  warm-park (`parkOnLoad`), which always yields to a user navigation (pushPageLoaded's
         *  own rule) and is cancelled here the same way; a user navigation in flight keeps its
         *  slot and pushPageLoaded then applies its supersede/dedupe rules to the fresh page ·
         *  overlay mode still holds · no OPEN overlay stage sits above the spare's stage (the
         *  comparison is `>`: a stage ADDED LATER paints ABOVE). The take, still inside the
         *  lock: the re-home (only if the window mode changed since the warm), the column and
         *  navKey memory, `activePreload = op`. Then, outside the lock: the Account warm's
         *  cancel if it yielded, `attach` (the friend, onLoad's pushes, the present arming),
         *  the 4 s outer timeout. If `attach` throws,
         *  `activePreload` is cleared SYNCHRONOUSLY under the lock before the caller's
         *  fallback runs — a deferred clear would let pushPageLoaded dedupe the fresh page
         *  against this dead op (same navKey) and dispose it, costing the user the tap. */
        public string? pushSpareChat(Action<SingleChatPage> attach, int column, string navKey, int timeoutMs = 4000)
        {
            if (dropSpareIfKeptUnproven())   // ★ perfb1 P-11 switch 2: a kept spare that is not PROVEN is "no spare" (dropped, cold path)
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
                /* ★ #1132 lever 5: a WARMING spare is no longer refused — it is TAKEN (same checks below, same take) and
                 * its attach waits for its own ixian:onload (attachSpareOnBoot). Measured: 9 `why=warming` opens at
                 * 239 / 323 ms vs 86 / 122 on a ready spare. SPARE_CLAIM_WARMING = false restores the refusal. */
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
                    why = SPARE_WHY_ORDER;   // ★ S14 (#1283): a chat-info ride needs the new stage appended LAST (the cold path)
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
                    navSeq++;             // #46 r2 R2-N5: a newer navigation than any posted cold re-run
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
            op.p1MarkSpare();   // ★ P-1 (#1127) — TEMPORARY: a spare open starts at the tap, not at the warm · ★ #1166 lever 4: + marks it a SPARE open (a method, not an `op.<field> =` write in this method — Session P L1·8)
            if (!(op.target is SingleChatPage scp) || !scp.spareShellBooted)
            {
                // ★ #1132 lever 5: taken WARMING — attach can never run onLoad into a document that has not booted, so it
                // runs at the spare's own ixian:onload; the present arms from there exactly as on a READY spare.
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

        /* ═══ ★ #1132 lever 5 — A TAP TAKES THE WARMING SPARE ═══
         *
         * pushSpareChat took the op (spareChatOp cleared → used once, a second tap reads `none` and pushPageLoaded
         * dedupes it on the same navKey; activePreload = op → a tap on another row supersedes it as for any staging
         * chat). Its document has NOT booted, so attach must not run yet (onLoad pushes into an unbooted document and
         * the shell's onload would run onLoad a second time). The attach is parked on the page and runs ONCE, on the
         * main thread, from the spare's own `ixian:onload` (webViewNavigating, after SingleChatPage.onNavigating marked it
         * booted). The re-check below is a BELT that does not fire today: pushSpareChat read spareShellBooted false on
         * this same main-thread turn and onNavigating (the only writer) runs on the main thread too, so no onload can land
         * in between; it keeps a future off-thread Navigating from parking an attach nobody runs (#46 r1 A-N6). After it, the path is the READY spare's: attach → onLoad → armPresentOnPainted (400 ms backstop)
         * → the outer timeoutMs present. NOTHING presents before attach — an unbooted, friend-less document is never
         * shown. A spare that does not boot within SPARE_CLAIM_BOOT_MS is cancelled and the host re-runs the tap on the
         * cold path (onSpareClaimAbandoned). The bot-room path is attach/onLoad's own and is unchanged. */
        private const bool SPARE_CLAIM_WARMING = true;      // the lever-5 dial: false = today's `why=warming` refusal
        private const int SPARE_CLAIM_BOOT_MS = 1000;       // ~4× the spare's remaining boot (WebView 72–79 + parse 102–109 ms, #796)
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
                P1Perf.line(OpenPerfRules.p1ClaimWait(P1Perf.msSince(t0)));   // ★ P-1 (#1127) — TEMPORARY: the wait this claim paid (fixed words + an int, #46 r1 C-cs2)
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
                Interlocked.Exchange(ref page.spareAttachOnBoot, null)?.Invoke();   // belt (unreachable while Navigating is main-thread, see above)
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

        /** ★ #1132 lever 5: drop a taken-warming spare that could not attach, and give the tap back to the host. The
         *  synchronous activePreload clear is pushSpareChat's attach-throws rule (the cold push must not dedupe against a
         *  dead op carrying the same navKey). `why` is a fixed word. Main thread. */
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
            P1Perf.line(OpenPerfRules.p1ClaimAbandon(why));   // ★ P-1 (#1127) — TEMPORARY (a fixed word, #46 r1 C-cs2)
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

        /** ★ #1132 lever 5: the host's chat sweep (HomePage.closeChatOverlays — a tab switch, the L6 cleardetail, a tx detail
         *  opened over another conversation) drops a STAGING chat only when it has a friend; a spare taken WARMING has none
         *  until its onload. This drops that one: abandoned first (a posted attach then returns) AND activePreload cleared
         *  SYNCHRONOUSLY under the same lock (abandonSpareClaim's rule, #46 r1 A-N2: a tap in the turn before cancelPreload's
         *  posted clear must not be refused `staging` or deduped against this dead op), the parked attach cleared, the op
         *  cancelled. No-op for anything else. Also run by dropSpareChat (a theme / language flip, sleep, low memory, host
         *  change: a pre-attach document is as stale as a slot spare). `why` is the caller's fixed word;
         *  OpenPerfRules.takenClaimRetries decides whether the tap still stands (#46 r1 A-N3): a stale document re-runs it
         *  on the cold path, a `close` / `host` / `stop` / `sleep` does not (the user or the app left). Any thread (the
         *  lock, the Exchange, cancelPreload's marshal; the re-run is posted to the main thread after the cancel's post). */
        public static void cancelTakenWarmingSpare(string why)
        {
            PreloadOp? op;
            long seq;
            lock (preloadLock)
            {
                if (!OpenPerfRules.takenClaimRetries(why))
                {
                    navSeq++;   // #46 r2 R2-N5: a LEAVE (close · host · stop · sleep) is newer than any posted cold re-run too — even with no op here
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
            P1Perf.line(OpenPerfRules.p1ClaimAbandon(why));   // ★ P-1 (#1127) — TEMPORARY (a fixed word, #46 r1 C-cs2)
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
                    return;   // #46 r2 R2-N5: the user tapped (or something navigated) after the cancel — that newer one wins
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

        /** ★ #1132 lever 5: the host re-runs a tap whose warming spare was abandoned (HomePage: the cold chat open). `navKey`
         *  is the C#-composed key pushSpareChat was given, never shell input. Default: nothing. */
        protected virtual void onSpareClaimAbandoned(string navKey)
        {
        }

        /** In-place present hook (#230): fired instead of OnAppearing when a modal-mode
         *  page is shown in place. Default no-op; LockPage arms biometrics off it. */
        public virtual void onPresentedInPlace()
        {
        }

        /** ★ N71 1.5: the LIVE lock page, or null. The lock is the visible surface
         *  whenever it is up, and it is fixed dark in both themes — so anything that
         *  paints from "the current surface" (the system bars) has to find it. The
         *  in-place case is the one that needs the modalOverlayOp lookup: such a lock is
         *  in no navigation collection at all. Read-only, never constructs.
         *
         *  ★★ #46 loop W-4.6 on #507: PUBLIC now, because `App.sweepStrandedCover` has to
         *  ask the lock a question — "did your WebView load?" — that no navigation
         *  collection can answer. The IN-PLACE case is the one the hatch needs most:
         *  Damir's failing session presented the app lock in place and it never loaded.
         *  ⚠ The lookup order puts the in-place op FIRST, which is right for a system-bar
         *  repaint and WRONG for "which lock is the user looking at" once two locks can
         *  stack. The hatch therefore checks the top of the ModalStack itself and falls
         *  back to this. */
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

        /** ★ Q4-③ re-review (#270 loop r2): TRUE while a LOCK is STAGING via
         *  pushModalLoaded — loaded invisibly, not presented yet (≤ timeout + 120ms).
         *  hasModalOverlay()/ModalStack/NavigationStack are all still BLIND in that
         *  window, so CallPage.lockUp() would have let a ring present: with a legacy
         *  page on top that ring takes the MODAL fallback, the lock is then pushed
         *  ABOVE it, and hideSurface (which may only ever pop the TOP modal) can no
         *  longer remove the call modal — a dead, back-swallowing page is left on the
         *  ModalStack under the lock and surfaces when the lock pops. Derived state
         *  only (activePreload is always cleared by presentPreload/cancelPreload), so
         *  this can never latch on and suppress the call UI. */
        public static bool isLockStaging()
        {
            lock (preloadLock)
            {
                PreloadOp? op = activePreload;
                if (op != null && op.modalMode && op.target is LockPage)
                {
                    return true;
                }
                /* ★★ #46 loop MAJOR-3 on #507 — the RESERVED turn, before the stage exists.
                 * See the lockPreloadPending field for the defect this closes. A negative age
                 * (the clock moved backwards) must not read as "just now" — the same guard
                 * ownIntentFresh() carries. */
                if (lockPreloadPending)
                {
                    double age = (Environment.TickCount64 - lockPreloadPendingAt) / 1000.0;   // ★ S16 #46 r1: monotonic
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
                    // #229b pattern: hide first (no-repaint property flip), let the
                    // frame commit, then detach + dispose the WebView.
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
                /* ★ F-4 (#395/#399): give the strip back to the page that is visible again.
                 * #393 MAJOR-4 put this in closeOverlay and believed it covered the resume
                 * lock — it does not. The lock is a MODAL overlay and closes through THIS
                 * method (LockPage.performUnlock and the ixian:change confirm path), so
                 * unlocking in light mode kept the lock's fixed-dark strip with light icons
                 * over a light Home until the next real navigation. This is the site the
                 * behaviour runs through (#395: pin the path, not the fix's existence). */
                repaintSystemBars(visibleSurfacePage(op.host));
            });
            // Q4-③ review (MAJOR-1): a call surface is never presented while a lock is up
            // — re-assert the VoIP state now the lock is going away (ring/bar returns on
            // the next UI tick; no live call = no-op).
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
                // #230: a lock shown in place on the OLD host would be stranded
                // invisible with back swallowed forever — drop and dispose it, and
                // clear the app's lock latch so the NEXT resume re-locks (fail closed).
                // Practically unreachable: host recreation needs user interaction,
                // which the visible lock blocks.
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
            // Q4-③ review (MINOR-7): the native call stage is parented to the OLD host's
            // grid — a re-created host would strand it (invisible, and `current` non-null
            // forever ⇒ no ring/bar for this call OR any later one until restart). Tear it
            // down and re-assert: a live call re-stages onto the new host on the next tick.
            try
            {
                CallPage.hideSurface();
                UIHelpers.refreshAppRequests = true;
            }
            catch (Exception ex)
            {
                Logging.warn("setOverlayHost (call surface): " + ex);
            }
            // A re-created host (HomePage singleton reset) orphans previous overlays —
            // tear their WebViews down defensively.
            foreach (PreloadOp op in stale)
            {
                try { op.target.leftCovered = true; op.target.Dispose(); } catch { }
            }
            // #315: a parked overlay is parented to the OLD host's grid — same orphan
            // class as the stale list above; tear it down with them.
            disposeParkedOverlay();
            // ★ Session P: the chat spare is parented to the old host's grid too.
            dropSpareChat("host");
        }

        public static SpixiContentPage? getTopOverlay()
        {
            lock (preloadLock)
            {
                return overlayStack.Count > 0 ? overlayStack[overlayStack.Count - 1].target : null;
            }
        }

        /** Q4-③ (#270): the registered overlay host (HomePage) — the grid the
         *  native call surface stages into. Null until HomePage registers. */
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

        /** W7 (Damir F5, Windows: Account → Change wallet password "hangs"): the stage
         *  INSET of the open overlay presenting `page` — Thickness.Zero when that page
         *  is not an open overlay (mobile takeover / push fallback), which is exactly
         *  the pre-W7 default.
         *
         *  A page opened FROM an overlay-hosted page passes this back as its own
         *  stageMargin (with column = -1) so it covers its OPENER EXACTLY. The #265 ②
         *  class this closes: a col-1 pin covers only the DETAIL region of the full-span
         *  Account pane, so the hub beside it stays visible AND live — every hub row
         *  still opens its sublevel, into a detail region hidden behind the new page.
         *  Nothing happens on screen, and the surface reads as frozen. Covering the
         *  opener makes the sublevel a real takeover: no live-but-blind surface left. */
        public static Thickness getOverlayStageMargin(SpixiContentPage page)
        {
            lock (preloadLock)
            {
                PreloadOp? op = overlayStack.Find(o => o.target == page);
                return op != null ? op.stageMargin : default;
            }
        }

        /* ★ SECURITY GATE (Opus review of #265, MAJOR-1; still load-bearing under Q4).
         * Call state must NEVER reach an UNTRUSTED WebView, and an untrusted WebView must
         * never be able to ACT on a call. MiniAppPage hosts third-party publisher code in
         * a SpixiContentPage — and it IS on the NavigationStack — so the old broadcast
         * would have handed it the caller's wallet address + the live VoIP session id,
         * which `onNavigatingGlobal` would then accept back as appAccept/appReject/hangUp
         * (i.e. a mini-app could answer or kill your calls).
         *
         * Q4-③ (#270) closed the OUTBOUND half structurally: there is no broadcast left at
         * all — call state is pushed to exactly ONE WebView, CallPage's own (see
         * CallPage.pushState). This flag now gates the INBOUND half: onAppAccept /
         * onAppReject / onNavigatingGlobal's hangUp all refuse a surface that returns
         * false. MiniAppPage overrides it to false; keep it that way. (The Q4 review
         * removed the now-dead getLivePages() enumerator this flag used to filter — the
         * gate itself must NOT be removed with it.) */
        public virtual bool acceptsCallPushes => true;

        /* Q4-③ (#270): the C18 per-WebView broadcast is GONE — Damir's F5 showed
         * its endpoint (N rings, N bars, roster-less identities). The three
         * broadcast entry points KEEP their names/callers (VoIPManager +
         * HomePage are untouched) but now present/dismiss the ONE native call
         * surface (CallPage). No shell receives any call push anymore — the
         * call-ui.js wirings were removed with this change (dead code). The
         * ★ #221 wall is intact: CallPage is its own WebView; the inbound
         * appAccept/appReject/hangUp verbs keep their acceptsCallPushes gates
         * (mini-apps still see nothing and can still act on nothing). */

        /** Assert the CURRENT VoIP state onto the native call surface —
         *  ring (incoming, unanswered) / bar (dialing, in-call) / dismissed.
         *  Idempotent; safe from any thread (CallPage marshals). */
        public static void broadcastCallState()
        {
            try
            {
                // Review MINOR-9: snapshot the VoIP state ONCE. endVoIPSession clears
                // currentCallContact on another thread, so re-reading it per branch could
                // NRE mid-teardown — and the catch below would then swallow it and leave a
                // STALE surface up. A torn-down (or half-torn-down) call = hide.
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

        /* ═══ ★★ L8 — A SLIDE-OUT IN FLIGHT SWALLOWS BACK ═════════════════════════════
         *
         * ⚠ THIS EXISTS BECAUSE THE FIRST CUT OF L8 MADE HARDWARE BACK EXIT THE APP.
         * `closeOverlay` removes the op from `overlayStack` synchronously, under the lock,
         * at the top — deliberately, so back handling and the same-tag sweep see it as
         * closed. Before L8 the stage went invisible on the next dispatcher turn, so that
         * window was about one frame. With the slide it is 220 ms of VISIBLE animation, and
         * a second back press in that window found an EMPTY stack, missed every shell route,
         * and fell through to `base.OnBackButtonPressed()` — which backgrounds the app while
         * the panel is still on screen.
         *
         * ⚠ The animation comment says the stage goes INPUT-DEAD first, and it does — but
         * `InputTransparent` governs TOUCH hit-testing on a VisualElement. The Android
         * hardware back button never consults the visual tree, so that guard does not travel
         * to the press this row put on the animated path. A counter does.
         *
         * Read by HomePage.OnBackButtonPressed BEFORE it can reach `base`. */
        private static int slideOutInFlight = 0;
        private static long slideOutStartedAt = 0;
        /* ⚠ THE BELT, and the break-my-verdict pass is why it is here. The counter alone is
         * a LATCH: if `TranslateTo` ever completes-never — the handler torn down mid-flight,
         * the animation ticker stopped because the app suspended inside the 220 ms — the
         * `finally` never runs and hardware back is dead for the rest of the session, with
         * no overlay on screen to explain it. This file already learned that lesson once:
         * `lockPreloadPending` is time-bounded for exactly the same hazard (:689). One
         * animation is 220 ms; a second is four hundred times too long to be real. */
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

        /* Hardware/host back: close the top overlay if one is open. Returns true when handled.
         * ★★ L8 (#630 mirror): `slideOut` is passed by the HARDWARE BACK caller only. The
         * other caller resurfaces a buried Account pane by closing the overlays above it —
         * that is housekeeping, not a back gesture, and it must stay instant. */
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
            long p1T0 = P1Perf.now();   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
            SpixiContentPage? host;
            PreloadOp? evicted = null;
            bool parked = false;
            lock (preloadLock)
            {
                // Reviewer MINOR-4: two racing closers (closeTopOverlay reads the top
                // outside the lock) must not double-run the teardown + host hook.
                if (!leaveStack(op))
                {
                    return;
                }
                // ★ L8: a back press within 220 ms of OPENING aborts the slide-in, whose
                // `finally` would then post TranslationX = 0 into the middle of the
                // slide-out and snap the panel back for a frame. The flag suppresses it.
                op.closing = true;
                host = overlayHost;
                // #46 r2 MINOR-1: only a BOOTED shell is worth keeping warm — a page
                // that presented via the 4s timeout with its WebView wedged
                // (pageLoaded false, the removePage never-booted branch) must take
                // the dispose path so the next tap constructs fresh (the pre-#315
                // self-heal); parking it would re-present the same dead page forever.
                if (op.parkOnClose && op.target.pageLoaded)
                {
                    // iOS-46 route (a) (#315): PARK — the stage stays in the host grid
                    // (hidden below), the page and its WebView stay alive and warm.
                    // #46 r1 MINOR-1: the slot is claimed in the SAME lock section
                    // that removes the op from the stack — an ixian:settings landing
                    // inside the hide window finds the parked op and re-presents it
                    // (net effect: the page simply stays open) instead of racing a
                    // duplicate SettingsPage into existence. Single slot: a different
                    // already-parked op (unreachable today — only Account parks) is
                    // evicted + disposed on the main thread below.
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
                string p1Kind = p1CloseStart(op, parked, slideOut);   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
                dropHoldShield(op);   // ★ S16 (#1294 (c)): a close during the hold takes the shield with it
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
                    // #46 r2: branch on the CLAIM decision (parked), not the flag —
                    // a parkOnClose op that failed the pageLoaded gate must take the
                    // dispose path below, never fall into a hide-only limbo.
                    if (parked)
                    {
                        // #46 r1 MINOR-1: hide ONLY while still parked — a re-present
                        // that already reclaimed the op (tap-Account-inside-the-window
                        // race) must not have its page hidden out from under it.
                        bool stillParked;
                        lock (preloadLock)
                        {
                            stillParked = parkedOverlay == op;
                        }
                        if (stillParked)
                        {
                            op.stage.Opacity = 0;
                            op.stage.InputTransparent = true;
                            /* ★★ L8 — THE PARKED BRANCH MUST RESET THE TRANSLATION TOO, and a
                             * smoke pin caught that my own fix had broken this. A parked op
                             * REUSES its stage on the next present, so a stuck translation
                             * comes back displaced. The slide-IN's `finally` used to be the
                             * only reset; it now skips a CLOSING stage (so it cannot snap one
                             * back mid-exit), which moved the guarantee onto the exit paths.
                             * The dispose branch below already resets. This is the other one. */
                            op.stage.TranslationX = 0;
                        }
                        if (stillParked)
                        {
                            p1CloseDone(p1Kind, p1T0);   // ★ P-1 (#1127) — TEMPORARY: the parked stage is hidden
                        }
                    }
                    else
                    {
                        // #326 (iOS-56 polish, Damir pick): a BACK-initiated close on iOS
                        // SLIDES the stage right (~250ms CubicOut) before the teardown —
                        // the WebView beneath is live (#225 architecture), so this is a
                        // true previous-screen reveal, the native-pop look. iOS-only:
                        // WinUI keeps the #229b instant flip (flash class), Android keeps
                        // its native transitions; non-back closes (close-audits, tab
                        // switches, removePage) pass slideOut=false and stay instant.
                        // #328 loop fixes:
                        // (1) the stage goes INPUT-DEAD before the first animation frame —
                        //     the op left overlayStack synchronously, so a second back-tap
                        //     during the slide would fall through popPageAsync onto the
                        //     native stack (the #272 pop-the-top class, audit MAJOR), and
                        //     any button in the closing page could still fire verbs on a
                        //     page mid-teardown;
                        // (2) COLUMN-PINNED stages (wide/iPad split, op.column >= 0) never
                        //     slide — phone pop-grammar across a split layout dragged the
                        //     pane over its neighbour (audit MINOR).
                        /* ═══ ★★ L8 (#641 batch) — THE SLIDE-OUT IS THE MIRROR OF THE SLIDE-IN ═══
                         *
                         * Damir, 2026-08-29: *"I like the slide in effect it's great makes it
                         * smoother, we just need a slide out, when closing the chat info on
                         * Android."*
                         *
                         * The rule is now: AN OP THAT SLID IN, SLIDES OUT — on every platform,
                         * `op.slideIn` being the same per-op flag `presentPreload` read. Chat
                         * info is the only caller that sets it today (#630), so nothing else
                         * changes behaviour, and a future surface that opts into the slide-in
                         * gets its mirror for free instead of needing a second decision.
                         * iOS keeps #326 as well: EVERY back-initiated close slides there,
                         * which is the native pop look and is not tied to the slide-in.
                         *
                         * ⚠ The overlay already left `overlayStack` at the TOP of this method,
                         * under the lock — so back handling, the same-tag sweep and
                         * closeTopOverlay all see it as closed for the whole 250 ms. That is
                         * the same rule that made the slide-IN fire-and-forget.
                         * ⚠ COLUMN-PINNED stages (wide/iPad split, op.column >= 0) never
                         * slide — phone pop-grammar across a split layout drags the pane over
                         * its neighbour (#328 audit MINOR).
                         * ⚠ The stage goes INPUT-DEAD before the first animation frame, so a
                         * second back-press during the slide cannot fall through onto the
                         * native stack (#272 pop-the-top class). */
                        bool isIos = Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS;
                        /* ⚠ TWO CORRECTIONS THE AUDIT FORCED, both about the word "mirror".
                         * ① NO COLUMN GUARD ON THE MIRROR. `slideStageIn` has never had one,
                         *    and chat info is pushed with column 1 AND slideIn true — so on a
                         *    wide window the panel slid IN and flipped OUT, which is exactly
                         *    the entry/exit drift this row exists to remove. #328's column
                         *    guard stays on the #326 path, where it was written.
                         * ② WINUI IS IN — Damir closed the dial, 2026-08-29. The earlier cut
                         *    held it back on the #229b WebView2 repaint hazard, but the
                         *    review pointed out that argument was already breached by the
                         *    entry half: `slideStageIn` has NEVER been platform-gated, so
                         *    Windows was already transforming that WebView on the way in.
                         *    Holding only the exit back bought no safety and guaranteed the
                         *    asymmetry this row exists to remove. */
                        bool mirrorSlide = op.slideIn;
                        bool legacyIosSlide = isIos && !op.slideIn && op.column < 0;
                        if (slideOut && (mirrorSlide || legacyIosSlide))
                        {
                            System.Threading.Interlocked.Exchange(ref slideOutStartedAt, Environment.TickCount64);
                            System.Threading.Interlocked.Increment(ref slideOutInFlight);
                            try
                            {
                                // ★ S14 (#1282): a None-mode stage (inputFixed) is never flipped
                                if (!op.inputFixed) op.stage.InputTransparent = true;
                                double w = op.stage.Width > 0
                                    ? op.stage.Width
                                    : (op.host.Width > 0 ? op.host.Width : 500);
                                /* ⚠ TWO timings, deliberately, and this is not drift.
                                 * A slide-IN op gets the EXACT MIRROR of `slideStageIn`
                                 * (220 ms, and CubicIn because the mirror of a decelerating
                                 * entry is an accelerating exit). Everything else on iOS keeps
                                 * #326 BYTE-FOR-BYTE (250 ms CubicOut) — that was Damir's own
                                 * pick for the native pop look, it ships today, and this row
                                 * has no mandate to re-time it. */
                                /* ★ #1166 lever 7: the host that animated this overlay's column in animates it out — the
                                 * reverse on the exit clock (ScreenSlideOutMs, CubicIn). Width: the stage keeps its width
                                 * (pinned, anchored at the column's leading edge) and fades while the host collapses the
                                 * column. Push: the host collapses the column at once, the opaque stage (pinned to the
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
                                    /* ★ Session I hybrid: the mirror — 40% travel + fade to 0, CubicIn.
                                     * ★ #1166 lever 12: the duration is the named ScreenSlideOutMs (160; was a literal 220). */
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
                        // #229b (Damir F5: chat-info → conversation flashed): HIDE first —
                        // an Opacity flip is the #225-proven no-repaint operation — let the
                        // frame commit, and only THEN detach + dispose. Removing/tearing
                        // down a WebView2's composition surface in the same frame it is
                        // still visible briefly flashes the reveal on WinUI.
                        op.stage.Opacity = 0;
                        // ★ S14 (#1282): a None-mode stage (inputFixed) is never flipped
                        if (!op.inputFixed) op.stage.InputTransparent = true;
                        /* ★ #1132 lever 11: the 100 ms is the WinUI half of #229b and stays there; Android only needs the
                         * hide on glass before the teardown — one frame (OpenPerfRules.closeHideWaitMs). iOS / Mac: 100, unchanged. */
                        await Task.Delay(OpenPerfRules.closeHideWaitMs(
                            Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.WinUI,
                            Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android));
                        p1CloseStep(p1Kind, "posted", p1T0);   // ★ #1147 (6) close probe — TEMPORARY: the posted hide wait is over
                        op.hostGrid.Children.Remove(op.stage);
                        p1CloseStep(p1Kind, "removed", p1T0);   // ★ #1147 (6) close probe — TEMPORARY: right after the Remove
                        p1CloseDone(p1Kind, p1T0);   // ★ P-1 (#1127) — TEMPORARY: the stage is removed
                        op.stage.TranslationX = 0;   // #326 belt: never hand a translated stage to any reuse path
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;   // reattach for a clean Dispose
                        op.target.Dispose();                    // tear the WebView down
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Overlay close failed: " + ex);
                }
                // ★ N73 review MAJOR-4: the overlay took the strip with it — give it back
                // to the page that is visible again, BEFORE the host's own close hook runs
                // (that hook may navigate, and a navigation repaints on its own anyway).
                repaintSystemBars(visibleSurfacePage(host));
                PreloadOp? hookRider = op.riderHook;   // ★ S14 (#1283): a held swap's chat info survives this chat's "close its info panes" hook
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

        /* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: `close <kind> start slide=`, on the close's main-thread
         * turn (only a claimed close gets here). slide = the slide-out branch will run (same test; a parked close never slides). */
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

        /* ★ #1147 (6) close probe — TEMPORARY, retire with the [P1] set: `close <kind> posted|removed ms=` from the SAME t0 as
         * `done` (the closeOverlay call), so the walk splits the Android close (159 / 435 ms, wait 16 ms) into the main-thread
         * waits + the slide (→ posted) and the Remove (→ removed). Fixed words + an integer: `step` is a literal at each call. */
        private static void p1CloseStep(string kind, string step, long t0)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            P1Perf.line("close " + kind + " " + step + " ms=" + P1Perf.msSince(t0));
        }

        /* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: `close <kind> done ms=` + the frame window. */
        private static void p1CloseDone(string kind, long t0)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            P1Perf.line("close " + kind + " done ms=" + P1Perf.msSince(t0));
            P1Perf.framesAfter("close-" + kind);
        }

        /* ★ N73 review MAJOR-4: repaint the Android system-bar strip for a page that is
         * becoming visible again WITHOUT a navigation. applyPlatformPageChrome covers a
         * page that loads, OnAppearing covers a page that is re-attached — an overlay
         * (chat info, Account) and an in-place LOCK are neither: the host was never
         * detached, so nothing fires when they go away. The resume lock is the sharp case,
         * because it paints the strip its own fixed dark and light icons: without this,
         * unlocking in light mode left a dark strip with light icons over a light Home
         * until the next real page navigation. No-op on every other platform. */
        /* ★ F-4: which page owns the strip once the thing on top of it goes away? An
         * overlay may still be open UNDER a closing lock (Account, chat info, the form
         * pane), and it — not the host — is what the user sees. Fall back to the caller's
         * page when the stack is empty. Cheap, and it removes the same approximation from
         * the overlay close path, where a second open overlay had the identical problem. */
        private static SpixiContentPage? visibleSurfacePage(SpixiContentPage? fallback)
        {
            try
            {
                /* ★ N71 1.5 (Damir F5 2026-08-19): A LOCK OUTRANKS EVERYTHING.
                 *
                 * A lock shown IN PLACE (#230) is in no collection this method used to
                 * consult — not overlayStack, not the NavigationStack — so the bars were
                 * painted from whatever sits UNDER it, and flipping the OS theme with the
                 * lock up recoloured the status and navigation bars against a screen that
                 * is fixed dark in both themes.
                 *
                 * The blindness is not new; the SYMPTOM is. reloadAllPages used to reload
                 * every page in turn, and each reload ran its own chrome pass, so the lock
                 * happened to repaint last and accidentally corrected the answer. #421
                 * replaced that sweep with a push, which is right — but it also removed a
                 * piece of last-wins luck the bars had been relying on.
                 *
                 * Same three tests CallPage.lockUp() uses, in the same order and for the
                 * same reason: in-place first (the case that has no page to find), then
                 * the modal stack, then the top of the navigation stack. Cheap, and it
                 * fails safe — if no lock is up, nothing below changes. */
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
                /* ★ F-4 (audit r2): with no overlay open and no caller page, the surface
                 * that becomes visible is the root navigation's CURRENT page. Reached when a
                 * modal-fallback lock was staged over a plain PUSHED page with no overlay
                 * open — the legacy money flow, scan, backup. (With the Account pane open
                 * the branch above already answers with that overlay, which is what the
                 * user sees.) Popping a modal is not a navigation, so without this
                 * repaintSystemBarsFor(null) resolved to null and repainted nothing. */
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

        /** ★ F-4: the ONE entry point for a page that becomes visible with no navigation
         *  and no overlay teardown behind it — today the COLD-START lock, which unlocks by
         *  rewriting the navigation stack (InsertPageBefore + removePage in LockPage.performUnlock)
         *  rather than by navigating or by closing an overlay. Same defect as the resume
         *  lock, second site. */
        /** ★ AND-7b (#407): repaint the bar for THIS page's own current surface. The home
         *  shell calls it on every tab change, because the surface under the status bar
         *  changes with the tab and nothing navigates. */
        protected void repaintOwnSystemBars()
        {
            repaintSystemBars(this);
        }

        public static void repaintSystemBarsFor(SpixiContentPage? page)
        {
            repaintSystemBars(visibleSurfacePage(page));
        }

        private static void repaintSystemBars(SpixiContentPage? page)
        {
#if ANDROID
            try
            {
                if (page != null)
                {
                    string bottom = page.liveSurfaceColorString();
                    string top = page.systemBarSurfaceColorString();
                    /* ★ F2 INSTRUMENTATION (log only): every repaint that DOES happen, with
                     * the page that asked and the two colours it resolved. Paired with the
                     * `bars/skip` line in App.lockOnPause this says, for one background,
                     * whether the pause-presented lock ever repaints the bars — and if it
                     * does, whether it asks for the wrong colour instead of not asking. */
                    SPIXI.Meta.SLockDiag.barsRepainted(page.GetType().Name, bottom, top);
                    SPlatformUtils.setEdgeToEdge(bottom, top);   // ★ AND-7d/e: bottom, top — BOTH live
                }
                else
                {
                    // ★ F2: resolved to nothing — nothing was repainted, and the bars keep
                    // whatever the previous screen asked for.
                    SPIXI.Meta.SLockDiag.barsNotRepainted("repaintSystemBars: visibleSurfacePage resolved null");
                }
            }
            catch (Exception ex)
            {
                Logging.warn("repaintSystemBars: " + ex);
            }
#endif
        }

        // Host hook: fired on the overlay HOST (HomePage) after an overlay closed —
        // the host was never detached, so OnAppearing does not fire; per-close
        // refreshes (Account exit, rating prompt) live here instead.
        /* ★★ #715 (Damir on device, 2026-08-30): "the confirm dialog — OS back goes back to
         * Account rather than dismissing the dialog." Session F gave DownloadsPage and
         * AppDetailsPage a shell back route in THEIR OnBackButtonPressed — but on mobile both
         * are HomePage OVERLAYS (#225), and Android delivers back to the page on the
         * navigation stack, which is HomePage. HomePage routed only Settings, ContactDetails
         * and SingleChatPage by name and then called closeTopOverlay, so the overlay closed
         * under its open dialog. ONE virtual instead of a fourth and fifth name: an overlay
         * that has a shell overlay open handles the press itself and returns true. */
        public virtual bool routeShellBack() { return false; }

        /* ★★ Session I — THE L14 COVER HANDSHAKE (#731's measured way-in flash, 56/88 ms).
         *
         * MECHANISM, measured by [PAINTDIAG] (#727 → #731, Android): on Account → Contacts
         * the shell consumed the spixi.landtab hand-off BEFORE C# hid the Account pane, but
         * the directory cover took 104–109 ms to reach glass and closeOverlay hid the pane
         * 20–50 ms into that build — the chat list showed through the gap. (The way-back was
         * clean: 9→4 ms. Windows way-in was already clean: the cover preceded the close by
         * ~90 ms.) So the pane must close ON the painted cover, not on exit — a handshake:
         *
         *   settings.html  ── ixian:handoff ──▶ SettingsPage: the ixian:back cleanup, then
         *                                       popOnCoverPainted() instead of popPageAsync()
         *   HomePage       ── onHandoff ──────▶ home.html consumeLandTab('handoff') (deterministic
         *                                       on WKWebView too, which drops storage events)
         *   home.html      ── ixian:coverpainted ▶ HomePage → coverPainted() → the waiter pops
         *   backstop: 400 ms (#326's completes-never grammar — ~4× the measured cover build)
         *
         * ONE waiter slot: only Account takes this route today. A cover that painted just
         * before the waiter registered (the storage event won by a wide margin) counts if
         * it is ≤ 600 ms old, so the pop is never held for a signal that already passed.
         * The two Logging.info lines carry fixed words only (the handover-gate log rule).
         * Retired with this batch: the whole [PAINTDIAG] set (two shell emits, the
         * HomePage handler, two C# stamps) — the smoke pin that held the set now holds
         * its absence + this handshake. */
        private static SpixiContentPage? coverWaiter = null;
        private static int coverWaitSeq = 0;
        private static long coverPaintedTick = 0;
        private const int CoverWaitBackstopMs = 400;
        private const int CoverPaintedFreshMs = 600;
#if WINDOWS
        private const int CoverSettleWindowsMs = 120;   // ★ B7 (#1084): WebView2 composition settle after `coverpainted`
#endif

        /// <summary>The overlay host's hook: push the hand-off consumer to the home shell.</summary>
        protected internal virtual void onCoverHandoff() { }

        /// <summary>★ S2 (Session AD): a PARKED page is re-presented (no onLoad) — a page that
        /// shows state another page may have changed re-pushes it here.</summary>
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
                // #46 r1 m4: a cover painted a moment ago has the same WebView2 composition exposure — same settle.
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
            P1Perf.line("landtab cover");   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set (HomePage's ixian:coverpainted)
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
            /* ★★ B7 (office walk #1084 = #1083 F1: Account → Contacts still flashes on WINDOWS; Android
             * passes with the same handshake). The shell's second rAF says the cover is committed, but
             * WebView2 composites a WebView that sits UNDER another native view (the home WebView under
             * the Account page) on its own schedule — the pop uncovered a home frame the compositor had
             * not yet replaced. A short settle, Windows only, and only on the "cover" signal (the
             * backstop has already waited 400 ms). Logged with the value so the walk can confirm it. */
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

        public virtual void onOverlayClosed(SpixiContentPage overlay)
        {
        }

        // Host hook (unit 6, #247): fired on the overlay HOST in the same main-thread
        // frame an overlay-mode page is made VISIBLE. Presentation-only — HomePage
        // pins the chat-info pane to its column + expands the column here, so the
        // pane appears fully painted in one frame (no empty strip while it loads).
        public virtual void onOverlayPresented(SpixiContentPage overlay)
        {
        }

        /* ★ #1166 lever 7 (#1165 (3)) — A HOST THAT OWNS AN OVERLAY'S COLUMN MAY OWN ITS MOTION.
         * The desktop chat-info pane lives in HomePage's col 2. Today the column snaps 0 → 360 in the present frame
         * and only the stage slides (one ~105 ms frame at the snap, p1-measurement row 6). With a ColumnMotion the
         * host animates its column on the slide clock and the STAGE does only its half:
         *   Width — the stage is laid out at the pane width (WidthRequest, Start: anchored at the column's leading
         *           edge, clipped by the window as the column grows), no travel, fades on the same clock.
         *   Push  — the stage is laid out at the pane width (End: its trailing edge on the window edge), opaque,
         *           travels the full pane width; the host widens the column ONCE at the end.
         * Presentation only: nothing re-attaches, no WebView is shared (#221), no bridge traffic. `None` (the
         * default, every other host and overlay) = today's 40% slide + fade, byte for byte.
         * Pure query — no side effects: revealStage (entering) and closeOverlay's slide branch (leaving) ask it. */
        public enum ColumnMotion { None, Width, Push }

        public virtual ColumnMotion overlayColumnMotion(SpixiContentPage overlay, bool entering, out double paneWidth)
        {
            paneWidth = 0;
            return ColumnMotion.None;
        }

        /* ★ #1166 lever 7: the LEAVING half's host side — called by closeOverlay right after the stage was pinned to
         * its width and before the stage animation starts (the column collapse rides the same 160 ms clock). */
        public virtual void startOverlayColumnExit(SpixiContentPage overlay, ColumnMotion motion)
        {
        }

        /* ★ #1166 lever 7: the slide clock, for a host that animates its column beside the stage. */
        public static uint slideInMs => ScreenSlideInMs;
        public static uint slideOutMs => ScreenSlideOutMs;
        public static Easing slideInEasing => ScreenSlideEasing;

        /* ★ #1166 lever 7: lay a stage out at a fixed width, anchored at the column's leading (Start) or trailing
         * (End) edge, so a column narrower than the pane CLIPS it instead of reflowing the shell inside. */
        private static void pinStageWidth(PreloadOp op, double width, bool alignEnd)
        {
            op.stage.WidthRequest = width;
            op.stage.HorizontalOptions = alignEnd ? LayoutOptions.End : LayoutOptions.Start;
        }

        /* ★ #1166 lever 7: the column motion is over — the stage fills its column again (a later window resize
         * re-sizes the pane as before). Main thread. No-op for a target that is not an open overlay. */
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

        // Unit 6 (#247): re-home a PRESENTED overlay stage. Presentation-only property
        // flips (attached props + margin) — nothing re-attaches, nothing repaints blank.
        // column >= 0 pins to that grid column (margin cleared); column < 0 = full-span
        // zero-margin takeover. Mutates op.column (this IS the op's placement from now
        // on — relayoutPinnedOverlays returns it here after a resize round-trip).
        // MAIN THREAD ONLY (called from onOverlayPresented / host size handlers).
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
                // #340 audit (B-MINOR-1): stageMargin is the op's MEMORY of the inset its
                // stage carries (a sublevel inherits it to cover its opener exactly — W7).
                // Rehoming rewrites the real margin, so the memory has to move with it.
                // FORWARD GUARD, not a live bug (r2 reviewer): the only pages given a
                // non-default stageMargin today are the Account pane and its encpass
                // sublevel, and rehomeOverlay's only callers pass ContactDetails, whose
                // margin is already default — so the sets are disjoint and this is a no-op
                // on every current path. It stops being a no-op the moment a rehomed
                // overlay opens a sublevel, and the failure then is the W7 one: a live
                // uncovered strip of the opener beside a sublevel that thinks it covers it.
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

        // #225-M2 (unit 6 batch): resizing across the pane breakpoint used to strand a
        // column-pinned overlay (chat col 1, info col 2) invisible-but-open in a
        // zero-width column. Re-home every pinned stage on each breakpoint crossing:
        // narrow → col 0 + full column-span (the mobile takeover presentation);
        // wide → back to its pinned column. Includes a still-STAGING overlay-mode op
        // (resize mid-load), so the present can never land in a collapsed column.
        // Does NOT mutate op.column — that is the memory of where to return.
        // Full-span ops (column < 0, incl. the margin-inset Account pane) are untouched.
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

        /* ★ #1080 F7 (Damir, walk ⑤: "resizing the Account pane: the RAIL disappears and a chat shows
         * below it"). relayoutPinnedOverlays skips full-span ops on purpose — but the Account pane is a
         * full-span op with a STAGE MARGIN (the 72dip rail strip, #245), and that margin only makes sense
         * while the home shell draws the rail. Below the breakpoint the home shell draws a bottom bar, the
         * strip showed whatever sat under it (the conversation, re-homed full-span by the loop above), and
         * the Account shell still laid out as a pane. Narrow → the margin drops to 0 (the stage covers the
         * window, like the phone takeover) and the op's MEMORY (op.stageMargin) is kept; wide → the margin
         * returns. Presentation-only property flips. Returns the inset pages touched so the host can tell
         * each one which layout it is in (SettingsPage.applyWindowWide). MAIN THREAD ONLY. */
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

        // Native pushes (legacy wallet/scan/mini-app pages, modals) issued FROM an
        // overlay page must ride the ROOT NavigationPage — an overlay page is not in
        // the navigation tree, so its own Navigation proxy is detached.
        protected INavigation hostNav
        {
            get
            {
                return (Application.Current?.MainPage as NavigationPage)?.Navigation ?? Navigation;
            }
        }

        // Pages whose content pops in AFTER ixian:onload (the conversation loads its
        // messages on a background task and reveals with a FadeTo) set this true in
        // their ctor and call signalPreloadReady() themselves at their reveal point.
        protected bool deferPreloadReady = false;

        // Set just before a preloaded page is presented; pages that re-render in
        // OnAppearing (the conversation's reloadScreen) consume it to skip the
        // redundant first re-render — the staged load already did that work.
        protected bool presentedFromPreload = false;

        // Live message routing (Utils.getChatPage) must also see a conversation that is
        // currently STAGING off-screen — its WebView is live and accepts UI pushes — so
        // messages arriving during the load-then-move window aren't dropped (audit m2).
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

        // Open a redesigned screen without flicker. Overlay mode (host = HomePage at
        // the top of the native stack): the page loads invisibly and is then SHOWN in
        // place — no push, no re-parent. Fallback (no host / a legacy page pushed
        // above the host): round-1 load-then-PushAsync. tag = replace-group (opening
        // a "chat" overlay closes the previous one AFTER the new one is visible —
        // seamless conversation switching); column pins the overlay to a grid column
        // (desktop: 1 = the detail pane; -1 = full span).
        // stageMargin (#245): insets the overlay stage inside the host grid — the
        // Account peer-pane leaves the home rail strip (leading 72dip) visible and
        // interactive. Presentation-only; zero margin = exact previous behavior.
        // parkOnClose (#315, iOS-46 route (a)): close hides + keeps the overlay warm
        // instead of disposing it (see PreloadOp.parkOnClose). Only HomePage's
        // narrow-mode Account push sets it.
        /* ★ Batch C (#546) C3: pre-create an overlay page into the PARKED slot without
         * presenting it. Fail-closed guards (all return false = nothing warmed, the tap
         * path stays the fresh-construct one): a lock up · a preload in flight · a
         * parked page already there · overlay mode not holding · no host grid. The
         * caller decides WHEN (HomePage: after the chats list first paints). */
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

        /* ★ C3 (#546, loop r1): an Account TAP while the warm page is still STAGING must
         * not be silently dropped (pushPageLoaded drops a new target while a preload is
         * active). If the in-flight preload IS the warm-parked page of this type, flip it
         * to PRESENT-on-load — the tap's answer arrives when the load finishes, which is
         * sooner than a fresh construct. True = the caller is done (a present is coming).
         * The flip happens under the preload lock, before presentPreload's park branch
         * reads parkOnLoad; if the park already happened, this returns false and the
         * caller's representParkedOverlay path presents the parked page instantly. */
        private static bool warmClaimRequested = false;   // loop r1 MINOR-4: a claim inside the preloadPending window
        public static bool claimWarmingOverlay<T>() where T : SpixiContentPage
        {
            lock (preloadLock)
            {
                if (activePreload != null && activePreload.parkOnLoad && activePreload.target is T)
                {
                    activePreload.parkOnLoad = false;
                    activePreload.p1Mark();   // ★ P-1 (#1127) — TEMPORARY: a claimed warm op's open counts from the tap
                    return true;
                }
                // loop r1 MINOR-4: warmParkedOverlay sets preloadPending one dispatcher turn
                // before activePreload exists — a tap in that window claims by FLAG; the
                // staging turn consumes it (below) and the op presents on load.
                if (preloadPending && warmPending)
                {
                    warmClaimRequested = true;
                    return true;
                }
            }
            return false;
        }

        /// <summary>
        /// ★★ V-19 / V-7 (#46 loop 2026-08-29) — A USER NAVIGATION WINS.
        ///
        /// This method used to DROP the target whenever anything was already staging,
        /// silently: the shell had already sent its verb, got no answer, no error and no
        /// result push, so it could not even fall back. ONE silent drop explained three
        /// separate reports — the lost deep link (row C8), "click through the chats list
        /// too fast and it does not register", and "sometimes the first click does not
        /// open the chat". The last one is the worst, because the FIRST click after a
        /// cold start lands inside the Account warm-park's 6000 ms budget.
        ///
        /// Damir's ruling, 2026-08-29: a user click ALWAYS wins a staging page. So:
        ///   · a BACKGROUND warm park (parkOnLoad) never competes — it yields, always;
        ///   · the SAME navigation arriving twice is deduped, not restarted, so hammering
        ///     one row cannot keep cancelling its own load and make it slower;
        ///   · anything else CANCELS what is staging and takes the slot.
        /// The only remaining silent drop is a lock shown in place, which is deliberate
        /// (#230) and where the user cannot act anyway.
        ///
        /// `navKey` identifies the navigation for the dedupe. Two nulls never match — a
        /// caller that does not name its navigation gets the supersede path, never a
        /// wrong dedupe.
        /// `supersedeRetries` covers the one-dispatcher-turn window in which the slot is
        /// RESERVED (`preloadPending`) but no op exists yet to cancel: there is nothing to
        /// supersede, so the call re-enters on the next turn instead of being discarded.
        /// The staging turn always clears `preloadPending`, so the window cannot outlive
        /// a turn and the retries cannot loop.
        /// </summary>
        public void pushPageLoaded(SpixiContentPage target, int timeoutMs = 4000, string? tag = null, int column = -1, SpixiContentPage? replaces = null, Thickness stageMargin = default, bool parkOnClose = false, bool parkOnLoad = false, string? navKey = null, int revealDelayMs = 120, bool slideIn = false, int supersedeRetries = 2)
        {
            PreloadOp? superseded = null;
            lock (preloadLock)
            {
                // #230 SECURITY (Opus review): never stage/present an overlay while a
                // lock is SHOWN IN PLACE. The lock stage was added LAST to the host grid
                // (topmost); a new overlay stage would be added on top of it, covering the
                // lock and exposing the content behind it. User input is already frozen by
                // the opaque lock stage, so this only guards PROGRAMMATIC navigation — the
                // real vector is a push-notification-driven onChat (App.startingScreen →
                // HomePage.onChat → pushPageLoaded) racing the resume-lock. Fail closed:
                // drop the target (the caller re-navigates after unlock; the deep-link is
                // intentionally lost rather than shown under the lock). Nor over the cover of a lock that could not be shown yet.
                if (lockCoverWaits() || modalOverlayOp != null)
                {
                    warmPending = false; warmClaimRequested = false;   // loop r2 R2-4: no stuck warm flags
                    try { target.Dispose(); } catch { }
                    return;
                }
                /* ★ S16 (#1320 F2): nor while a lock is still STAGING (≤ 1.2 s, the desktop idle lock) — the supersede
                 * below would cancel the lock (#629). Dropped like the #230 case. The age is the lock's reservation stamp
                 * (pushModalLoaded sets lockPreloadPendingAt, monotonic ms; no second lock can reserve while one stages); past
                 * 5 s a stuck stage no longer blocks navigation, and cancelPreload still never cancels a lock. */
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
                        // The background warm park always yields. It exists to make a
                        // LATER tap fast; competing with a live one would be the whole
                        // defect in reverse.
                        warmPending = false; warmClaimRequested = false;
                        try { target.Dispose(); } catch { }
                        return;
                    }
                    if (activePreload != null)
                    {
                        if (navKey != null && activePreload.navKey == navKey)
                        {
                            // The SAME navigation is already staging. Answer it by letting
                            // it finish — cancelling and re-staging would restart the load
                            // and make an impatient second tap SLOWER than one tap.
                            try { target.Dispose(); } catch { }
                            return;
                        }
                        // A different, user-initiated navigation. Take the slot.
                        // ⚠ If the staged page has ALREADY claimed its present, tryFinish
                        // inside cancelPreload returns false and it presents anyway; the
                        // new page then stages and, sharing the tag, replaces it. A brief
                        // wrong screen beats a navigation that never happened.
                        superseded = activePreload;
                        activePreload = null;
                        warmPending = false; warmClaimRequested = false;
                    }
                    else
                    {
                        // The reservation window: the slot is taken but no op exists yet,
                        // so there is nothing to cancel. Re-enter on the next dispatcher
                        // turn, by which time the staging block has run.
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
                    navSeq++;   // #46 r2 R2-N5: a navigation (not the background warm park) — newer than any posted cold re-run
                }
            }
            if (superseded != null)
            {
                // Queued BEFORE the staging block below, so the outgoing stage is gone
                // from the host grid before the new one is added.
                cancelPreload(superseded);
            }

            MainThread.BeginInvokeOnMainThread(() =>
            {
                // OVERLAY mode when a host is registered AND nothing legacy is pushed
                // above it (else the overlay would render beneath the pushed page) —
                // otherwise fall back to round-1 load-then-PushAsync from this page.
                SpixiContentPage? oh;
                lock (preloadLock) { oh = overlayHost; }
                bool overlayMode = oh != null
                    && (Application.Current?.MainPage as NavigationPage)?.Navigation.NavigationStack.LastOrDefault() == oh;
                SpixiContentPage hostPage = overlayMode ? oh! : this;

                Grid? hostGrid = hostPage.Content as Grid;
                View? targetContent = target.Content;

                if (hostGrid == null || targetContent == null)
                {
                    // Nowhere to stage — plain push (pre-fix behaviour).
                    lock (preloadLock) { preloadPending = false; warmPending = false; warmClaimRequested = false; }   // r2 R2-4
                    presentPlain(target);
                    return;
                }

                ContentView stage = new ContentView
                {
                    Opacity = 0,
                    InputTransparent = true,
                    CascadeInputTransparent = true,
                    Margin = stageMargin,   // #245: zero by default; peer-pane rail inset
                    // #248 (Damir F5: dark slivers on light mode while dragging the
                    // divider): WebView2 composition surfaces LAG a resize — paint the
                    // stage with the page's own themed surface so any exposed strip
                    // matches the shell instead of whatever sits behind the stage.
                    // ★ S9 A3 #1173 (8): a page that owns its ground (the Downloads dialog's scrim) → transparent.
                    BackgroundColor = target.ownsStageGround ? Colors.Transparent : target.pageSurfaceColor,
                };

                // Q1 review (#266/#267 loop, ① formpane): a CHAINED push INHERITS the slot of
                // the overlay it replaces when the caller left the defaults. AppNewPage /
                // AppDetailsPage cannot see the host's column state, so their replaces: pushes
                // fell back to column = -1 (full span) — picking a file/URL in the col-1
                // add-app pane blew the details screen up into a full-window takeover, exactly
                // the quirk ① was meant to kill. Presentation-only; a non-overlay caller (no
                // matching op in the stack) keeps the -1 default.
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
                op.stageMargin = stageMargin;   // W7: geometry memory (see PreloadOp.stageMargin)
                // #315: parking only makes sense for the in-place overlay presentation —
                // a push-fallback page leaves the host grid at present time.
                op.parkOnClose = parkOnClose && overlayMode;
                op.parkOnLoad = parkOnLoad && overlayMode;   // C3 (#546): a non-overlay fallback cannot park — it presents
                op.navKey = navKey;                         // ★★ V-19: the supersede dedupe key
                op.revealDelayMs = revealDelayMs < 0 ? 0 : revealDelayMs;   // ★★ item 6
#if ANDROID
                /* ★ S12 E (#1267, V-26): a COLD chat open (no warm spare) had the same one flat ground frame as the held
                 * opens (walk #1266: the first open of the recording) — it revealed its opaque stage before the native WebView
                 * had drawn. It now takes the same hold as the warm spare (holdStageUntilDrawn → the paint answer → the
                 * S12 grounds wait), with the spare's zero shadow so the input flip never re-parents the WebView (#1101).
                 * ★ S12 #46 r1 (R1-MAJOR-1): ONLY a list → chat open. A chat → chat swap (a wide pane, a shared-group row,
                 * "Send message" over an open chat) keeps today's opaque reveal: the same-tag sweep closes the old chat in
                 * the same turn, so a held (transparent) new chat would show the list or the empty pane between the two.
                 * And only a SingleChatPage (NIT-3: a `replaces:` push can inherit the "chat" tag). */
                bool chatOpenNow;
                lock (preloadLock) { chatOpenNow = overlayStack.Exists(o => o.target is SingleChatPage); }
                if (overlayMode && tag == "chat" && target is SingleChatPage && !chatOpenNow)
                {
                    op.holdUntilDrawn = true;   // ★ S14 (#1282): its permanent container comes from applyStageContainer below
                }
                /* ★ S13 (#1277): a chat → chat swap is HELD too — the R1-MAJOR-1 problem (the sweep closed the old chat in the same
                 * turn, so the transparent new chat showed the list) is solved by deferring that sweep to the release
                 * (PreloadOp.deferredStale, closeDeferredStale). Android only, like the hold. */
                else if (overlayMode && tag == "chat" && target is SingleChatPage && chatOpenNow)
                {
                    op.holdUntilDrawn = true;
                    op.deferredStale = new List<PreloadOp>();
                }
                /* ★ S13 (12-FLASH): EVERY overlay chat stage (the held list → chat open AND the chat → chat swap) gets the permanent
                 * container (the zero shadow) and NO input cascade — the same pair as the warm spare (see "★ S13 (12-FLASH, launch
                 * blocker)"): the reveal / close input flips then never re-parent the chat WebView.
                 * ★ S13 (#1277, walk recordings 09:53 / 09:54): EVERY overlay stage, not only the chat — chat info slides in and its
                 * `liftStageInput` flip re-parented ITS WebView the same way (skeleton → the chat underneath → skeleton). */
                /* ★ S14 (#1282): the permanent container (applyStageContainer) is applied below, once op.slideIn is known. */
                /* ★ S14 (#1283): a pending chat-info ride-along is owned by THIS push only when it is the held chat → chat swap of the
                 * full-screen layout; any other chat push drops it (chat info then closes the old way). */
                if (target is SingleChatPage)
                {
                    rideStaged(op, op.deferredStale != null && column < 0);
                }
#endif
                /* ★★ L9 (#707, Damir 2026-08-30): "On mobile all subscreens slide. On desktop
                 * only the chat info from the actual chat slides in and out; the rest
                 * crossfades or just appears instant."
                 * So the per-op flag stays what it was (chat info is the ONE caller that
                 * sets it, on every platform), and MOBILE adds a platform rule on top: an
                 * in-place overlay that takes the whole screen (column < 0 — a column-pinned
                 * pane on a wide iPad split keeps #328's rule and never slides) slides in
                 * from the trailing edge. L8's mirror then slides it out for free, because
                 * it reads this same flag. Desktop is untouched: Windows/Mac ops keep the
                 * opacity flip unless the caller asked for the slide.
                 * ⚠ The push FALLBACK (no overlay host) is not here on purpose — a plain
                 * PushAsync already carries the platform's own push transition. */
                bool mobilePlatform = Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.Android
                    || Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.iOS;
                /* ★ #718 (Damir on device): ACCOUNT IS A PEER TAB — "same as Apps and Wallet" — so
                 * the mobile rule excludes the `settings` tag. Everything pushed FROM Account
                 * (Backup, Downloads, Change password) is a subscreen and still slides. */
                bool peerTab = tag == "settings";
                /* ★ #735① (Damir, Release build on the Motorola, 2026-08-31): THE CONVERSATION
                 * LEAVES THE MOBILE SLIDE RULE — "it's always yanky", the motion jumps straight
                 * to the end; a janky slide is worse than none. Amends #707 the way #718 did
                 * for Account: tag `chat` is excluded; sublevels and takeovers keep theirs
                 * (walk rows A1–A4 passed). The cause is the chat-open stutter, not the slide:
                 * the shell's one-shot paint of the whole history lands on the UI thread inside
                 * the 300 ms window — Session I's [CDPERF] chat-open stamps measure exactly
                 * that, and the L10-shape fix (present → post → chunk) follows the numbers.
                 * Consequence (one flag, entry AND exit — L8): the conversation's close is the
                 * pre-#707 state again — instant on Android/Windows, the #326 250 ms CubicOut
                 * on an iOS back. A separate exit dial is a one-line change if his eye asks. */
                bool conversation = tag == "chat";
                op.slideIn = overlayMode && (slideIn || (mobilePlatform && column < 0 && !peerTab && !conversation));   // ★★ item 6: only the in-place present can slide · L9: every mobile subscreen does · #718: not a peer tab · #735①: not the conversation
                // loop r2 R2-4: the warm flags clear on EVERY staging outcome — a stuck
                // warmPending made a later claim return true with no present coming
                lock (preloadLock)
                {
                    warmPending = false;
                    if (warmClaimRequested)
                    {
                        warmClaimRequested = false;            // a tap landed inside the pending window (MINOR-4)
                        if (op.parkOnLoad)
                        {
                            op.parkOnLoad = false;             // present on load instead of parking
                        }
                    }
                }
#if ANDROID
                /* ★ S14 (#1282): the permanent container is a CLIP now (applyStageContainer — the zero shadow made PlatformWrapperView
                 * software-draw the whole stage on every fade step); held / parking stages always keep one (the input flip).
                 * #46 fix r1 (R1 MINOR-1): the Developer "None" applies ONLY to a stage that slides in (the case it probes); every
                 * other stage keeps the clip. ⚠ Dev-only hazard, accepted for the probe: a None stage is born input-live, so while
                 * it stages (Opacity 0) and while it closes it is hit-testable — a tap there lands on the invisible / leaving page.
                 * Applied before hostGrid.Children.Add (no handler yet). */
                if (overlayMode)
                {
                    op.containerWord = applyStageContainer(stage, S11ChatRules.stageNeedsInputFlip(op.holdUntilDrawn, op.parkOnClose || op.parkOnLoad, op.slideIn));
                    op.inputFixed = op.containerWord == "none";
                    stage.CascadeInputTransparent = false;
                }
#endif

                try
                {
                    // Detach the content from the unrealized page so restoring it later is
                    // a real property change (Parent must come back to the page pre-push).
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
                    rideCancelled(op);   // #46 fix r1 (R1 MINOR-4): an owned ride never outlives its owner's staging → chat info closes the old way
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

        /* ————— Modal variant (#229, the LOCK screen) ————————————————————————————
         * Same load-then-present staging as pushPageLoaded, but the target is
         * presented with PushModalAsync on the ROOT nav (covers overlays AND pushed
         * pages — the lock's requirement). Differences, both deliberate:
         *   1. NEVER drops the target. The lock is a security/privacy surface — if
         *      another preload is in flight, staging is impossible (non-Grid host)
         *      or staging throws, fall back to an IMMEDIATE plain modal push
         *      (pre-#229 behaviour: flickers, but always locks).
         *   2. Shorter timeout: the screen the user left stays visible while the
         *      lock stages, so exposure is capped at ~1.2s (lock.html is local and
         *      typically signals in well under 300ms).
         * SECURITY: staging changes presentation TIMING only — auth logic, unlock
         * events and the encpass path are untouched; the staged page keeps its own
         * isolated WebView (SECURITY.md §1). */
        public void pushModalLoaded(SpixiContentPage target, int timeoutMs = 1200)
        {
            lock (preloadLock)
            {
                if (preloadPending || activePreload != null)
                {
                    navSeq++;   // #46 r3 R3-N1: the busy fallback is a navigation too (a lock over a posted cold re-run)
                    presentPlainModal(target);
                    return;
                }
                preloadPending = true;
                navSeq++;   // #46 r2 R2-N5
                /* ★★ #46 loop MAJOR-3 on #507: the lock is RESERVED from here, one whole
                 * dispatcher turn before `activePreload` exists. Every exit below clears it. */
                lockPreloadPending = target is LockPage;
                lockPreloadPendingAt = Environment.TickCount64;
            }

            MainThread.BeginInvokeOnMainThread(() =>
            {
                // Stage in THIS page's grid — but an OVERLAY page's Content is null
                // (it lives in the host's stage, #225), so fall back to the overlay
                // host's grid; else plain modal push (never drop a lock).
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
                    BackgroundColor = target.pageSurfaceColor,   // #248: themed resize backing (lock = its own dark)
                    // Q4-③ (#270): a LOCK must cover EVERYTHING, including a live
                    // call's native ring/bar stage (Z_CALL_SURFACE = 100).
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
                        lockPreloadPending = false;   // ★ MAJOR-3: activePreload answers from here
                    }
                    hostGrid.Children.Add(stage);   // WebView gets a handler → starts loading

                    // Reviewer MAJOR-1: the lock's threat model is "someone else resumes
                    // the app" — while the lock stages (≤ timeout+120ms), the old screen
                    // must not accept INPUT either. Do not rely on the invisible stage
                    // hit-testing (iOS skips alpha-0 views); freeze the host outright.
                    // Restored on every path: present/timeout/abandoned/exception (the
                    // presentPreload finally) and the staging-failure catch below.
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
                        lockPreloadPending = false;   // ★ MAJOR-3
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
                        hidePrivacyShield();   // #438: the lock is on screen — uncover
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Exception while modally pushing " + target.GetType().Name + ": " + ex.GetType().Name);
                    // Reviewer MINOR-5, fail CLOSED: a LOCK that failed to present must
                    // clear the app's active-lock latch, else every later resume skips
                    // locking until restart.
                    if (target is LockPage)
                    {
                        (Application.Current as App)?.onLockPresentFailed();
                        hidePrivacyShield();   // #438: a failed lock leaves the app UNLOCKED
                    }
                }
            });
        }

        // C3 loop r1: the park decision reads parkOnLoad UNDER the lock, so a concurrent
        // claimWarmingOverlay flip (an Account tap mid-load) reliably turns the park into a present
        private static bool parkOnLoadNow(PreloadOp op)
        {
            lock (preloadLock) { return op.parkOnLoad; }
        }

        /* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: `[P1] open <kind> present ms= overlay= slide=` +
         * the 600 ms frame window. ms counts from the op's construction (or the spare attach). */
        private static void p1Present(PreloadOp op, bool overlay)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            string kind = P1Perf.kind(op.target);
            P1Perf.line("open " + kind + " present ms=" + P1Perf.msSince(op.p1Start)
                + " overlay=" + (overlay ? "1" : "0") + " slide=" + (overlay && op.slideIn ? "1" : "0")
                + (op.containerWord.Length > 0 ? " container=" + op.containerWord : ""));   // ★ S14 (#1282): clip | shadow | none (fixed words)
            P1Perf.framesAfter("open-" + kind);
            if (op.p1FromSpare)
            {
                op.target.p1SpareAfterArm();   // ★ #1166 lever 4 probe — TEMPORARY
            }
        }

        /* ★ #1166 lever 4 PROBE — TEMPORARY, retire with the [P1] set; NO FIX (#1165 (2)). p1-measurement lever 4: the
         * gap after a chat present is on the SPARE path only (spare: 2–3 drops, gap 66–122 ms; cold: 0 drops, gap 22).
         * The hypothesis is the chat's loadApps() — this says what really runs. For 600 ms after a SPARE present, every
         * C#→shell push of THIS page is stamped `[P1] spare-after push=<verb> t=<ms> q=<0|1>` (q=1 = queued, the shell
         * was not loaded) and a named work item `[P1] spare-after work=<word> t=<ms>` (SingleChatPage.loadApps: one tag);
         * the window closes with `[P1] spare-after end n=<pushes>`. Read beside `frames open-singlechatpage` (same
         * clock: the present). Grammar = the P-1 stamp set: <verb> is the code-defined executeUiCommand function name,
         * lowercased and cut to [a-z0-9_]{1,30} ("js" for a raw script) — never an argument, a name or an address.
         * Dev-only: armed only when P1Perf.enabled (a store build compiles every body to a no-op and never arms). */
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

        /** ★ #1166 lever 4 probe — TEMPORARY: a named work item inside the window. `what` is a code literal word. */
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
                    // Let the shell paint the data its onload handler just pushed before
                    // the page becomes visible (queued EvaluateJavaScriptAsync work).
                    // ★★ Item 6: per-op now. A page that paints a SKELETON at boot asks
                    // for 0 and shows it; holding it would present a finished panel and
                    // the skeleton would never be seen (which is exactly what happened).
                    if (op.revealDelayMs > 0)
                    {
                        /* ★★ Session M: the shell's `ixian:painted` (bridge.painted, sent one
                         * committed frame after its first real render) ends the hold early.
                         * WhenAny, never WhenAll: the timer must still fire for a shell that
                         * does not signal, and no page may be held longer than it is today. */
                        await Task.WhenAny(Task.Delay(op.revealDelayMs), op.painted.Task);
                    }

                    if (op.abandoned)
                    {
                        // The staged page bailed out while the present was queued (the
                        // conversation's bot-not-ready path blocks the main thread past
                        // the timeout) — honour the bail: never show a dead page (M1).
                        op.hostGrid.Children.Remove(op.stage);
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;
                        op.target.Dispose();
                    }
                    else if (op.modalMode)
                    {
                        // MODAL present (#229/#230, the lock screen). Damir F5 proved the
                        // PushModalAsync present STILL flashes on WinUI — the modal push
                        // re-attaches the WebView, the structural #225 repaint. So, like
                        // #225 screens, the lock is SHOWN IN PLACE (opacity flip, zero
                        // re-attach) whenever its host is the top-of-stack page with no
                        // modal above — the stage was added LAST, so it covers Home AND
                        // every open overlay. Only when something native is pushed/modal
                        // above (money flow, mini-app) fall back to the real modal push.
                        INavigation? rootNav = (Application.Current?.MainPage as NavigationPage)?.Navigation;
                        bool canShowInPlace;
                        lock (preloadLock)
                        {
                            // #230 SECURITY (Opus re-audit): in-place present is only SAFE
                            // over the registered overlay host (HomePage) — that page's
                            // OnBackButtonPressed swallows back while a lock is up AND
                            // pushPageLoaded's guard blocks overlays covering the lock.
                            // App.OnResume stages the resume lock on the CURRENT page,
                            // which may be a pushed LEGACY page (Wallet Send / Scan / Backup
                            // / mini-app / …). Those pages pop themselves on back with NO
                            // hasModalOverlay guard, so an in-place lock hosted by them is
                            // dismissable via hardware back → content exposed without auth.
                            // When the host is NOT the overlay host, fall through to the
                            // real PushModalAsync (ModalStack sits above the page tree and
                            // the LOCK page's own OnBackButtonPressed swallows back).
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
                            // #438: the lock's stage is now visible ABOVE the privacy
                            // shield — uncover, the lock is the cover from here.
                            hidePrivacyShield();
                            // OnAppearing never fires for an in-place present — give the
                            // page its "really visible now" signal (LockPage arms
                            // biometrics off it; default is a no-op).
                            try { op.target.onPresentedInPlace(); }
                            catch (Exception ex) { Logging.warn("onPresentedInPlace failed: " + ex); }
                        }
                        else
                        {
                            // Detach the stage, restore the page's Content and push it
                            // modally on the ROOT nav — fully painted, no boot frame.
                            op.hostGrid.Children.Remove(op.stage);
                            op.stage.Content = null;
                            op.target.Content = op.targetContent;

                            op.target.presentedFromPreload = true;
                            // A lock must never be silently dropped — root nav, else the host's.
                            await (rootNav ?? op.host.Navigation).PushModalAsync(op.target, Config.defaultXamarinAnimations);
                            hidePrivacyShield();   // #438: the modal is on screen — uncover

                            // Reviewer MINOR-2: re-apply platform page chrome now the page is
                            // really attached (iOS insets read 0 while staged) —
                            // mirrors the push path. ★ AND-7 (#401) deleted the Android-15
                            // modal branch this used to also serve.
                            await Task.Delay(250);
                            op.target.applyPlatformPageChrome();
                        }
                    }
                    else if (op.overlayMode && parkOnLoadNow(op))
                    {
                        // ★ C3 (#546): WARM PARK — loaded, data pushed, never shown. The stage
                        // stays hidden in the host grid exactly as a parked-on-close page does;
                        // representParkedOverlay presents it on the first Account tap. A page
                        // that only PRESENTED via the timeout (WebView wedged, pageLoaded false)
                        // is not worth keeping — dispose it, the tap constructs fresh (#46 r2
                        // MINOR-1, the same rule parkOnClose applies). A parked slot claimed
                        // meanwhile (a manual open that closed while we loaded) wins: never two.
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
                        /* ★ #1041 (#46 r1, auditor A MINOR): the page loaded OFF-SCREEN, and its
                         * load-time chrome pass (checkIfPageLoaded → applyPlatformPageChrome) painted
                         * the ONE process-wide Android bar pair from ITS surface — so a warm park
                         * finishing while the user sat on the Wallet hero left dark glyphs on the
                         * blue hero. The page the user actually sees takes the bars back. */
                        /* ★ #1042 (#46 r2): NULL fallback, not op.host — with a fallback the resolver returns
                         * that page and never reaches the root navigation's CurrentPage, so a page pushed
                         * directly (scan, backup, a call) inside the warm window would get Home's bars. */
                        try { repaintSystemBars(visibleSurfacePage(null)); }
                        catch (Exception ex) { Logging.warn("warm park repaint: " + ex.GetType().Name); }
                    }
                    else if (op.overlayMode)
                    {
                        // OVERLAY present (#225): the view is already attached + painted —
                        // showing it is a property flip, nothing re-attaches, nothing can
                        // repaint blank. Content stays hosted in the stage until close.
                        /* ★★ #46 A3 (MINOR), RE-SCOPED BY r2 R2-2 — THE STAGE IS INPUT-DEAD
                         * FOR THE FIRST 32 ms OF THE ENTRY. NOT FOR THE WHOLE 300 ms.
                         *
                         * DEFECT: this line used to CLEAR InputTransparent right before
                         * `revealStage`. Session I's hybrid entry (grep
                         * `Session I hybrid: 40% travel`) starts the stage at 40% travel with
                         * `Opacity = 0`, and this file's own easing puts opacity below 3 %
                         * until 15.3 ms — one frame at 60 Hz. A tap in that window is
                         * delivered to a page the user cannot see at all.
                         *
                         * PREVENTS: exactly that mis-delivered tap, and NOTHING WIDER. The
                         * window blocked is SlideInputDeadMs = 32 ms (two frames; the full
                         * measured curve is tabulated on that constant), after which
                         * `liftStageInput` makes the stage live again with ~89 % of the
                         * animation still to run. Round 1 put the only clear in
                         * `slideStageIn`'s `finally` and so blocked the entire 300 ms — a tap
                         * at 250 ms, when the stage is at 99.0 % opacity and 0.41 % of its
                         * travel from home, was discarded; before round 1 it was delivered.
                         * That `finally` clear is still there, as the BELT (see it).
                         *
                         * ⚠ r3 R3-6 — SEARCHABLE ANCHORS, NOT LINE NUMBERS. The `file:line`
                         * citations here were HEAD offsets in a file this loop has since grown
                         * by hundreds of lines, so they pointed at the wrong place
                         * (:1706-1708 → :1689, :1728 → :1718, :2375 → :2388, :2573 → :2586).
                         * ⚠ r4 R4-1: FIVE, not four. That sweep wrote "every" and missed the
                         * one in the DEFECT paragraph above it: `:3060-3064` was Session I's
                         * hybrid entry at HEAD and lands in unrelated code in this tree —
                         * ⚠ r5: and it has ALREADY MOVED AGAIN since r4 named it, which is the
                         * whole argument: r4 wrote what that offset pointed at, r4's own
                         * insertions in this docblock pushed it 21 lines, and the description
                         * rotted inside the round that wrote it. So this says only that it
                         * rots, never what it currently hits. Where the entry moved to is
                         * deliberately NOT a number here either, it is the anchor above. So the paragraph retiring rotted citations shipped one,
                         * and the universal claim is what hid it: "all of them" reads as a
                         * completed sweep, so nobody re-counts. Five, all anchors now.
                         * A number rots on the next edit and nothing reports it; a quoted
                         * string is found by grep and, when it stops matching, the grep returns
                         * NOTHING BUT THIS INSTRUCTION instead of pointing somewhere plausible.
                         * (An anchor quoted here matches itself — so every count below includes
                         * the instruction that states it.)
                         *
                         * The EXIT path has always guarded this and says so in as many words
                         * (grep "stage goes INPUT-DEAD before the first animation frame" —
                         * THREE lines: this instruction and the two exit sites); this closes
                         * the entry/exit asymmetry with the same rule, scoped to the frames
                         * that actually justify it. ⚠ r4 R4-4: that grep used to carry a
                         * leading "the" and claim two sites. It returned ONE line — itself.
                         * The slide-out site opens "⚠ The stage goes" (capital, so the article
                         * excluded it) and the #328 loop-fixes site wrapped the sentence across
                         * two comment lines, out of reach of any single-line grep. That site is
                         * reflowed and the article is out of the anchor; run it and see three.
                         *
                         * Both reveal paths (fresh present here, and the parked re-present —
                         * grep "a re-presented parked overlay") route through `revealStage`,
                         * so both end input-live: the no-slide branch immediately (it is fully
                         * visible in that same frame), the slide branch at SlideInputDeadMs
                         * through `liftStageInput`, with the `finally` as the belt behind it.
                         *
                         * The assignment to TRUE is explicit rather than assumed: the stage is
                         * constructed input-transparent (all THREE stage constructions — the
                         * page path, the modal path and Session P's pre-warm spare — grep
                         * `InputTransparent = true,` WITH the trailing comma, the object-
                         * initialiser form; ⚠ r4 R4-4 / Session P: in THIS file that grep
                         * returns SEVEN lines, not three — the three constructions, the
                         * `CascadeInputTransparent` that follows each of them and matches as
                         * a substring, and this instruction) and every exit path
                         * sets it back, but a reveal that depends on someone else's leftover
                         * state is the class of bug this row is about.
                         *
                         * REVERSAL: put `op.stage.InputTransparent = false;` back here and drop
                         * the clears; the incoming page is tappable again while it is still
                         * fully transparent and 40 % off-screen. ⚠ If you revert only HALF —
                         * the clear here without removing the later clears — nothing breaks; if
                         * you remove ALL THE LATER CLEARS without restoring one here, the
                         * overlay is permanently input-DEAD, which is a worse bug than the one
                         * this fixes. (r3 R3-6: "BOTH later clears" was the count before r2
                         * R2-2 added `liftStageInput`; there are three now.) */
                        // ★ S14 (#1282): a None-mode stage (inputFixed) is never flipped
                        if (!op.inputFixed) op.stage.InputTransparent = true;
                        /* ★★ Item 6 (Damir): SLIDE IN from the trailing edge — revealStage
                         * (shared with the parked re-present since L9, #707) — which is now
                         * also what makes the stage input-live again. */
                        revealStage(op);
                        lock (preloadLock)
                        {
                            overlayStack.Add(op);
                        }

                        // Unit 6 (#247): presentation-time layout on the HOST in the
                        // same frame the overlay becomes visible (chat-info pane pin +
                        // column expand). Runs BEFORE the same-tag close below, so a
                        // replaced pane's onOverlayClosed sees the new one already open.
                        try
                        {
#if WINDOWS
                            op.target.wv2Stamp("present");   // ★ Session K [WV2]
#endif
                            op.target.onPreloadPresented();
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("onPreloadPresented failed: " + ex.GetType().Name);
                        }
                        p1Present(op, true);   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
                        try
                        {
                            op.host.onOverlayPresented(op.target);
                        }
                        catch (Exception ex)
                        {
                            Logging.warn("onOverlayPresented failed: " + ex.GetType().Name);
                        }

                        // Same-tag replacement (chat switching): close the previous
                        // overlay of this tag only AFTER the new one is visible —
                        // a seamless swap with no intermediate frame.
                        // Q1 re-review (#267 loop): the op REPLACES is excluded from the
                        // tag sweep — since a chained push now INHERITS the replaced
                        // overlay's tag, it would otherwise match here, be removed from
                        // overlayStack, and then miss the `replaces` lookup below → the
                        // fallback `removePage` would fire on a page that is no longer an
                        // overlay (spurious exception log + a Dispose racing the fade).
                        // The `replaces` branch is the ONE owner of that teardown.
                        if (op.tag != null)
                        {
                            List<PreloadOp> stale;
                            lock (preloadLock)
                            {
                                stale = overlayStack.FindAll(o => o != op && o.target != op.replaces && o.tag == op.tag);
                            }
                            if (op.deferredStale != null && op.holdUntilDrawn)
                            {
                                op.deferredStale.AddRange(stale);   // ★ S13 (#1277): closed when the new chat's grounds come back (closeDeferredStale)
                                /* #46 r1 m1: the old chat stays on glass but goes input-dead, so a tap meant for the new chat never lands in
                                 * the old conversation (its stage has the permanent container + no cascade: no re-parent). */
                                foreach (PreloadOp s in stale)
                                {
                                    s.swappedOut = true;
                                    try { s.stage.InputTransparent = true; } catch (Exception) { }
                                    dropHoldShield(s);   // ★ S16 (#1294 (c)): swapped out — the new chat's own shield covers the hold
                                }
                            }
                            else
                            {
                                foreach (PreloadOp s in stale)
                                {
                                    closeOverlay(s);
                                }
                            }
                            takeRide(op, stale);   // ★ S14 (#1283): the chat info riding this swap stays on glass until the deferred close (a no-op without an owned ride)
                        }

                        // Chained navigation: close/remove the page this one replaces —
                        // also only now that the replacement is visible (reviewer MAJOR:
                        // the old removePage(this)-at-stage-time orphaned the caller's
                        // overlay stage and left a dead frame under the new screen).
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
                                op.host.removePage(op.replaces);   // legacy pushed caller
                            }
                        }

                        // Overlays never get OnAppearing — run the once-visible refresh
                        // (app requests / call bar / per-page data) explicitly.
                        try
                        {
                            UIHelpers.refreshAppRequests = true;
#if IOS
                            // iOS-29 r2 (#303) review MAJOR-1: chat is presented through THIS
                            // machinery on iOS too, so OnAppearing never fires for it — attach
                            // the keyboard observer here as well (idempotent; chat.html-gated).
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
                        // PUSH fallback (no overlay host / a legacy page pushed above it):
                        // detach the stage, give the Content back to the page, and present
                        // it the round-1 way.
                        op.hostGrid.Children.Remove(op.stage);
                        op.stage.Content = null;
                        op.target.Content = op.targetContent;

                        if (op.host.Navigation.NavigationStack.Contains(op.host))
                        {
                            op.target.presentedFromPreload = true;
                            await op.host.Navigation.PushAsync(op.target, Config.defaultXamarinAnimations);
                            p1Present(op, false);   // ★ P-1 (#1127) — TEMPORARY: the push fallback's present (overlay=0)

                            // Chained navigation (legacy parity: push new, then remove the
                            // caller from beneath it).
                            if (op.replaces != null)
                            {
                                op.target.removePage(op.replaces);
                            }

                            // Re-apply platform page chrome now the page is really attached:
                            // iOS SafeAreaInsets() read ZERO while it loaded off-screen (M2).
                            await Task.Delay(250);
                            op.target.applyPlatformPageChrome();
                        }
                        else
                        {
                            // The user navigated away while the page was staging — drop it
                            // and tear the hidden WebView down. ★ N73 review MAJOR-4: the
                            // staged page's own load already repainted the strip (its
                            // WebView navigated), so hand it back to the host.
                            op.target.Dispose();
                            repaintSystemBars(overlayHost);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Preload present failed: " + ex.GetType().Name);
                    // Fail CLOSED (reviewer MINOR-5): see presentPlainModal.
                    if (op.modalMode && op.target is LockPage)
                    {
                        (Application.Current as App)?.onLockPresentFailed();
                        // #438: onLockPresentFailed leaves the user UNLOCKED, so a shield
                        // left up here would strand the app opaque with no way in.
                        hidePrivacyShield();
                    }
                    try { op.target.Dispose(); } catch { }
                }
                finally
                {
                    // Reviewer MAJOR-1: unfreeze the host that pushModalLoaded froze —
                    // on EVERY outcome (ready/timeout/abandoned/exception). No-op if it
                    // was never frozen; never touches non-modal ops.
                    if (op.modalMode)
                    {
                        try { op.hostGrid.InputTransparent = false; } catch { }
                        lock (preloadLock) { if (activePreload == op) activePreload = null; }   // no longer staging: the sync below reads it
                        syncKeyCover();   // every other end of a staged lock: the modal push, abandoned, a throw
                    }
                    lock (preloadLock) { if (activePreload == op) { activePreload = null; } }
                    /* #46 fix r1 (R1 MINOR-4): every present outcome of a ride OWNER that did not reach takeRide (abandoned, the
                     * push fallback, an exception before the sweep) drops the ride → chat info closes the old way. After takeRide
                     * the slot is empty: a no-op. */
                    rideCancelled(op);
                }
            });
        }

        /// <summary>
        /// ★★ Item 6: the slide itself. Always resets the translation, so a stage that is
        /// reused (the parked overlay) can never come back displaced — a failed or
        /// interrupted animation must not leave a screen half off the edge.
        /// </summary>
        /* ★★ #685 (Damir 2026-08-28): "the speed of chat info (and any subsequent screen
         * that will have the slide in effect) should be a little bit slower, more smooth."
         *
         * ★★ AND THE CURVE IS NOT A NEW INVENTION — IT IS THE HOUSE ONE, WHICH THIS
         * ANIMATION WAS NOT USING. `tokens.css` declares
         *     --easing-standard: cubic-bezier(0.2, 0, 0, 1)
         * and every in-document transition rides it. This stage rode `Easing.CubicOut`,
         * which starts at MAXIMUM velocity — the panel appears to be already moving on
         * frame one, and that abruptness is what reads as "not smooth". The house curve
         * eases out of rest and decelerates harder into place. So the fix for Damir's ask
         * and the fix for a real disagreement between the two motion systems are the same
         * edit, and a smoke pin now holds the C# curve equal to the token's numbers.
         *
         * ⚠ THE EXIT IS DELIBERATELY NOT CHANGED. The mirror slide-out stays 220 ms
         * (`Easing.CubicIn`, the #326 pairing): an exit that matches the entry feels slow,
         * because the user has already decided to leave. Enter 300 / exit 220 is the
         * asymmetry, and it is a choice, not an oversight. Damir asked about the slide IN.
         *
         * ⚠ #46 A6 — CORRECTED. This used to claim `slideIn: true` "has exactly ONE caller …
         * so nothing else moves with this". That was true when it was written and is FALSE
         * today: the per-op flag is `op.slideIn = overlayMode && (slideIn || (mobilePlatform
         * && column < 0 && !peerTab && !conversation))` (grep `op.slideIn = ` — one
         * assignment; r3 R3-6 replaced a rotted `:2445`), so on a PHONE the platform
         * half of that OR catches every full-screen overlay whose tag is neither `settings`
         * nor `chat` — ContactNew, AppNew, AppDetails, Backup, EncryptionPassword and
         * Downloads all slide, none of which passes `slideIn: true` at its call site.
         * ⚠ #804: the last three of those six are now the Account's NO-CAP FALLBACK, so a
         * current shell never opens them on a phone. The structural claim above is
         * unaffected — a page that is pushed still slides — but do not read the list as
         * six reachable surfaces (the loop's auditor B; #772).
         * What is still true, and is the point: `slideIn: true` as an EXPLICIT argument has
         * one caller (chat info, from the chat header — grep `slideIn: true` in
         * SingleChatPage.xaml.cs, exactly one hit; r3 R3-6 replaced a rotted `:563`, which is
         * `:726` today — and it is the only one that slides on DESKTOP); and every screen
         * that slides — by flag or
         * by platform rule — rides this curve and this duration, so they cannot drift. */
        private const uint ScreenSlideInMs = 220;          // ★ #1166 lever 12 (#1165 (4)): was 300 (and 220 before #685)
        /* ★ #1166 lever 12: the mirror exit, named so the pair has ONE home (it was a literal 220 twice in closeOverlay).
         * Close stays faster than open (#326 asymmetry): 220 / 160. subscreen-slide.css / .js carry the same pair, and
         * a pin holds the four equal. */
        private const uint ScreenSlideOutMs = 160;
        /* ★ Session I — THE HYBRID (Damir's A1 note, ruled "hybrid" 2026-09-02): every slide-in
         * is now SLIDE + FADE — a shorter travel (40% of the stage width instead of 100%) with
         * opacity 0 → 1 over the same 300 ms and the same curve, and the mirror exit fades
         * out over its 220 ms while travelling the same 40%. Shorter travel means fewer
         * pixels per frame at the same duration — the motion reads smoother on a dropped
         * frame, which is the whole reason. ALL or NONE: the in-shell subscreen slide
         * (subscreen-slide.css) carries the same 40% and the same opacity ramp, and a smoke
         * pin holds the two equal — a view moving differently than the page beside it reads
         * as a different kind of screen (#725). */
        private const double SlideTravel = 0.4;

        /* ★★ #46 r2 R2-2 (MINOR) — HOW LONG THE ENTERING STAGE IS INPUT-DEAD, IN MILLISECONDS.
         *
         * DEFECT (round 1's own fix): A3 made the stage input-dead before the first entry
         * frame and put the ONLY clear in slideStageIn's `finally` — i.e. after the whole
         * 300 ms translate+fade. Its docblock justified that with "fully hit-testable while
         * effectively invisible for the first ~1-2 frames" and then made the page dead for ten
         * to twenty times that. Concrete regression: contacts FAB → Add contact (one of the
         * seven sliding phone overlays), tap the name field at ~250 ms — before this constant
         * that tap was discarded, no focus, no keyboard. It used to be delivered.
         *
         * THE MEASURED CURVE, from this file's own easing (`ScreenSlideEasing`, the
         * cubic-bezier(0.2, 0, 0, 1) solved above) over ScreenSlideInMs = 300:
         *      8 ms → opacity  0.7 %      33 ms → 19.5 %      150 ms → 87.8 %
         *     16 ms →          3.3 %      50 ms → 40.6 %      250 ms → 99.0 %
         *     25 ms →         10.0 %      60 ms → 50.0 %      300 ms → 100 %
         * ★ #1166 lever 12: the entry is 220 ms now — the same curve compressed ×0.73: opacity crosses 3 % at ~11 ms
         * and is ~33 % when the 32 ms block lifts (the 300 ms table above is kept as measured).
         * Opacity crosses 0.03 at 15.3 ms — ONE frame at 60 Hz. At 250 ms the stage is at
         * 99.0 % opacity with 0.41 % of the stage width left to travel: plainly there, plainly
         * readable, and under round 1 it ate the tap. (The round-2 review estimated ~83 %
         * opacity / ~17 % travel at that instant; the real curve is steeper still, so the
         * finding was understated, not overstated.)
         *
         * SO THE BLOCK IS 32 ms — two frames at 60 Hz — which covers the ≤ 3 % window with a
         * full frame of margin and hands the remaining ~89 % of the animation back to the
         * user. At the moment it lifts the stage is at 18.2 % opacity and 32.7 % of the stage
         * width from home. That is deliberate: taps from there on are NOT mis-delivered,
         * because the platform hit-tests a translated view where it is DRAWN, so the tap lands
         * on what the user sees. ⚠ That last sentence is platform behaviour READ, not measured
         * in this tree; if it is ever falsified the honest response is a larger number here,
         * not a return to blocking the whole animation.
         *
         * ⚠ THE `finally` CLEAR STAYS, AS THE BELT, and the pin asserts both halves together.
         * This timer can be starved, and MainThread.BeginInvokeOnMainThread can be dropped on
         * a tearing-down window; a stage that ends input-DEAD is a permanently untappable
         * page, which is far worse than the tap this fixes. Belt and timer both clear the same
         * flag to the same value, so they cannot disagree.
         *
         * REVERSAL: delete SlideInputDeadMs and liftStageInput and the only clear is the
         * `finally` again — every sliding overlay is input-dead for its full 300 ms, and the
         * tap at 250 ms on a page at 99 % opacity is discarded again. */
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

        /* ★★ Item 6 (Damir): SLIDE IN from the trailing edge. Presentation only — the
         * view is already attached and painted, so this animates a transform on a stage
         * that is finished, never a re-attach. Fail-soft: an unmeasured stage falls back
         * to the host width, and a host with no width falls back to the opacity flip. The
         * translation is always reset, so a stage that is reused (the parked overlay) can
         * never come back displaced.
         * ★ L9 (#707): ONE reveal for the fresh present AND the parked re-present. The
         * slide is NOT awaited: the caller registers the overlay in the stack and lays the
         * host out right after, and back handling, the same-tag sweep and closeTopOverlay
         * all read that stack. Waiting 220 ms before registering would leave the overlay
         * invisible to every one of them while it was on screen. */
#if ANDROID
        /* ★ G-1: the longest the list is held over a chat open. Above it the grounds come back anyway (today's
         * behaviour, never worse) and the line says why=cap. 250 ms = the P-1 budget (100 ms) with room for a slow
         * phone; the [CDPERF] frames/ms line decides whether it is right (#294). */
        private const int HoldCapMs = 250;

        /* ★ G-1 (session 2): SHOW the stage now with every ground under the chat WebView TRANSPARENT — the stage, the
         * page content it carries, the MAUI WebView and the native WebView — so what is on glass until the chat draws
         * is the chats list beneath, not a plain page ground (#1115: 2 plain + 1 grey frame per open). The chat
         * document paints its own opaque ground (chat.html `html, body { background: var(--surface-screen) }`), so the
         * first chat frame covers the list completely. When PresentHold ends (drawn, cap, or no view) the grounds come
         * back — they are the resize backing (#248) — ALWAYS, even on a close, so a parked chat never keeps a hole; the
         * stage goes input-live only if no close started (the A3 rule: input-live when fully visible). */
        private static void holdStageUntilDrawn(PreloadOp op)
        {
            Android.Webkit.WebView? native = null;
            try { native = nativeWebViewOf(op.target._webView); } catch (Exception) { }   // ★ #1132 lever 1 (A1): the renderer's .Control — the direct cast was null on every open (why=noview)
            string nbgPre = P1Perf.enabled ? nativeGroundToken(native) : "none";   // ★ S10 F1 [P1] — TEMPORARY: the native base at hold start
            setHoldGrounds(op, native, true);
            addHoldShield(op);   // ★ S16 (#1294 (c)): BEFORE the stage shows — taps during the hold land on the shield, not the list
            op.stage.Opacity = 1;
            PreloadOp held = op;
            Android.Webkit.WebView? heldView = native;
            /* ★ S11 C (#1262) 10-FLASH (V-26). The S10 recording: the list (held) → 4 flat ground frames → 1 grey frame →
             * the chat — the release came BEFORE the chat WebView composited (PresentHold ends on the visual-state
             * callback + one frame, and the release paints the grounds opaque at once). CANDIDATE (default ON): the hold
             * asks the chat shell for a fresh paint (`paintAck` → its `ixian:painted` two frames later, i.e. Chromium is
             * producing frames for the now-visible view) and releases one frame after that answer; the grounds stay
             * transparent until then; the 250 ms cap stays the backstop. Developer switches (DevPage, dev mode only):
             * candidate OFF = the old path below, unchanged · skip the grounds write / the input flip at the release
             * (each then runs FlashDeferMs later). The [P1] probe stamps every frame from the hold to 8 after the release. */
            int flash = flashBitsNow();
            int seq = ++op.holdSeq;   // ★ S11 C2 (#1263, R1-m5): this hold's number on the stage
            S11FlashProbe? probe = S11FlashProbe.start(native);
            if (!S11ChatRules.flashOn(flash, S11ChatRules.FlashCandidateOff))
            {
                p1HoldProbe(op);   // ★ P-1 (#1127) — TEMPORARY: the A1 probe, before the hold (the candidate path)
                S11PaintHold.start(held, heldView, HoldCapMs, (frames, ms, why, vscSeen, ackAt, stale) =>
                    releaseHeld(held, heldView, nbgPre, frames, ms, why, flash, true, vscSeen, ackAt, stale, seq, probe));
                return;
            }
            p1HoldProbe(op);   // ★ P-1 (#1127) — TEMPORARY: the A1 probe (#1123 (1): why=noview), always before the hold
            Spixi.PresentHold.start(native, HoldCapMs, (frames, ms, why) =>
            {
                if (S11ChatRules.flashOn(flash, S11ChatRules.FlashSkipGrounds | S11ChatRules.FlashSkipInput))
                {
                    releaseHeld(held, heldView, nbgPre, frames, ms, why, flash, false, why == S11ChatRules.WhyVsc, -1, 0, seq, probe);   // ★ S11 C: a skip switch on the old path
                    return;
                }
                probe?.released(why, frames, ms, false, why == S11ChatRules.WhyVsc, -1, 0, flash);   // ★ S11 C [P1] — TEMPORARY: the release tick
                try
                {
                    setHoldGrounds(held, heldView, false);
                }
                catch (Exception) { }
                try
                {
                    if (!held.closing && !held.swappedOut)
                    {
                        held.stage.InputTransparent = false;   // (#46 r2 R2-n1) its own try: a failed restore never leaves the chat input-dead
                    }
                }
                catch (Exception) { }
                dropHoldShieldFor(held, seq);   // ★ S16 (#1294 (c)): the hold is over — the stage takes the taps (or is closing / swapped out)
                if (P1Perf.enabled)
                {
                    // ★ S9 A-FLASH C2 — TEMPORARY, retire with the [P1] set: did the release touch the native WebView base?
                    P1Perf.line("hold release bg=" + (held.target.keepsNativeWebViewTransparent || heldView == null ? "kept" : "set"));
                    // ★ S10 F1 — TEMPORARY, retire with the [P1] set: the NATIVE SpixiWebview base at hold start and after release
                    P1Perf.line("hold nbg pre=" + nbgPre + " post=" + nativeGroundToken(heldView) + " vg=" + groundTokenOf((heldView?.Parent as Android.Views.View)?.Background));
                }
                Logging.info("[CDPERF] chat held frames={0} ms={1} why={2}", frames, ms, why);   // ★ G-1 — TEMPORARY, retire with the set
            });
        }

        /* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set. A1 (#1123 (1)): what the hold sees when it starts.
         * pv = the platform view's framework class name, [a-z0-9] only, capped at 37 (so `pv=<name>` fits 40), or `none`.
         * ★ #1132 lever 1: nat = 1 when nativeWebViewOf found the android.webkit.WebView the hold drives (9 tokens). */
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

        /** ★ G-1: the four grounds under the chat WebView — transparent while held, the page surface after. */
        private static void setHoldGrounds(PreloadOp op, Android.Webkit.WebView? native, bool held)
        {
            op.groundsHeld = held;
            Color ground = held ? Colors.Transparent : op.target.pageSurfaceColor;
            op.stage.BackgroundColor = ground;
            op.targetContent.BackgroundColor = ground;
            /* ★ S10 F1 (#1254): the chat's MAUI WebView ground is NEVER written here — on the compat renderer the write lands on
             * the handler's platform view (the renderer, per the pv= log; VisualElementRenderer → ViewHandler.MapBackground), a
             * layer of the WebView stack: applyPageSurfaceColor keeps it Transparent; the stage + content are the #248 backing. */
            if (op.target._webView != null && !op.target.keepsNativeWebViewTransparent)
            {
                op.target._webView.BackgroundColor = ground;
            }
            /* ★ S9 A-FLASH C2 (#1205): the chat's NATIVE base stays transparent through the whole hold — a base-colour change is
             * a Chromium re-raster (the one grey frame). Only a page that does not keep it (none holds today) gets it back. */
            if (native != null && !op.target.keepsNativeWebViewTransparent)
            {
                native.SetBackgroundColor(held ? Android.Graphics.Color.Transparent
                    : Android.Graphics.Color.ParseColor(op.target.pageSurfaceColorString));
            }
            if (!held)
            {
                /* ★ S13 (#1277, #46 r1 M1): a held swap's old chat leaves right after the new chat's grounds come back — on the
                 * candidate path that is S12GroundWait's end (the new WebView has DRAWN), on the old / immediate / deferred paths
                 * the release itself — so nothing but a chat is ever under the new chat's transparent grounds. */
                closeDeferredStale(op);
            }
        }

        /* ★ S16 (#1294 (c), Android): THE HOLD-TAP SHIELD. During the hold the stage is input-dead (no cascade, the permanent
         * container) and transparent, so a tap went THROUGH to the chats list under it (a second chat opened). An empty MAUI
         * ContentView does not consume a touch on Android; its platform view does once it is Clickable. The shield is a
         * transparent sibling inserted just UNDER the held stage in hostGrid (same column / row / span / margin), so a live
         * stage still takes every tap first; excluded from accessibility. hostGrid's own InputTransparent is never touched.
         * Removed at the release (dropHoldShieldFor), on close (closeOverlay), on swap-out, and by the backstop. */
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
                            v.Clickable = true;   // consumes the tap (the boot cover's recipe, MainActivity)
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

        /** ★ S16 (#1294 (c)): the release's drop — only for the hold that owns the stage now (S11ChatRules.deferredOwns: a newer
         *  hold of the same stage keeps the shield). Main thread. */
        private static void dropHoldShieldFor(PreloadOp op, int seq)
        {
            if (!S11ChatRules.deferredOwns(seq, op.holdSeq))
            {
                return;
            }
            dropHoldShield(op);
        }

        /** ★ S10 F1 [P1] — TEMPORARY, retire with the set: the native WebView's Background as 8 lowercase hex (a ColorDrawable),
         *  `none` for null / another drawable / a failed read (S10MediaRules.argbToken — the [P1] grammar has no '#'). */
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

        /** ★ S10 #46 r1 M6 [P1] — TEMPORARY: one drawable → 8 hex (a ColorDrawable) or `none`. Also read for the renderer
         *  ViewGroup (`vg=`, the native WebView's parent — the layer the pv= log says the MAUI write lands on). */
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

        /* ═══ ★ S11 C (#1262) 10-FLASH — the candidate hold, the dev switches, the [P1] probe (Android only) ═══ */

        /** The Developer-screen switch bits that ACT now (0 = the shipped behaviour: candidate ON, nothing skipped).
         *  Read once per hold (two Preferences reads); dev mode off → 0 whatever is stored. */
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

        /* ★ S14 (#1282) — THE OVERLAY STAGE'S PERMANENT CONTAINER (MAUI 10.0.71 source). Since #1101 / 13c every Android overlay
         * stage carried a zero shadow (Brush.Black, Opacity 0) to keep its WrapperView. But a SolidPaint shadow is paint type SOLID
         * (≠ NONE), so PlatformWrapperView.dispatchDraw draws a shadow; the stage's background is a ColorDrawable, not a
         * PlatformShadowDrawable → drawShadowViaDispatchDraw, which after every invalidate() software-draws the whole subtree
         * (the WebView included) into an ALPHA_8 bitmap. The chat-info slide fades: each Opacity step → ViewExtensions.UpdateOpacity
         * → wrapperView.ScheduleInvalidate() (only when Shadow != null) → that software draw on EVERY frame (open-contactdetails
         * S12 drop 0 max 11–22 → S13c drop 2–7 max 44–77). A CLIP keeps the same container (NeedsContainer: Clip != null) with no
         * shadow: ClipChanged → SetHasClip only; UpdateOpacity does not invalidate (Shadow null); dispatchDraw clips to the cached
         * path (GetClipPath rebuilds it only on a size change) — no per-frame software work. The geometry never cuts content:
         * RectangleGeometry.AppendPath ignores the bounds PathForBounds gets, so the path is this fixed rect, ±1e5 DIPs.
         * Developer switch (dev mode, Android): Shadow = the 13c recipe · None = no container and no input flip, for a stage that
         * needs no flip only (needsInputFlip false); a held / parking stage keeps the clip. Main thread, before the stage gets its
         * handler. Returns the fixed word for the [P1] present line. */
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
                stage.InputTransparent = false;   // born input-live: no container is ever needed, nothing ever flips (PreloadOp.inputFixed)
            }
            else
            {
                double h = S11ChatRules.ContainerClipHalf;
                stage.Clip ??= new Microsoft.Maui.Controls.Shapes.RectangleGeometry(new Microsoft.Maui.Graphics.Rect(-h, -h, 2 * h, 2 * h));
            }
            return S11ChatRules.containerWord(pick);
        }

        /** The release of a held stage with the dev switches applied: the grounds back (the #248 resize backing) and the
         *  stage input-live (unless a close started — the A3 rule), each its own try; a SKIPPED action is not dropped, it
         *  runs FlashDeferMs later (never a hole, never an input-dead chat). Then the same [P1] / [CDPERF] lines as the old
         *  release. Main thread. ★ S11 C2 (#1263, R1-m5): the deferred action skips when a newer hold of the same stage
         *  started inside the FlashDeferMs (that hold owns the grounds and the input now). */
        private static void releaseHeld(PreloadOp held, Android.Webkit.WebView? heldView, string nbgPre, int frames, long ms, string why,
            int flash, bool candidate, bool vscSeen, int ackAt, int staleAcks, int seq, S11FlashProbe? probe)
        {
            bool skipGrounds = S11ChatRules.flashOn(flash, S11ChatRules.FlashSkipGrounds);
            bool skipInput = S11ChatRules.flashOn(flash, S11ChatRules.FlashSkipInput);
            if (!skipGrounds)
            {
                /* ★ S12 E (#1267, V-26): on the candidate path the grounds wait for the native WebView's own draw
                 * (S12GroundWait); the old path (candidate off) and a null view keep the immediate write. */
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
                dropHoldShieldFor(held, seq);   // ★ S16 (#1294 (c)): input-live now — the shield goes with the hold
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
                        dropHoldShieldFor(held, seq);   // ★ S16 (#1294 (c)): the deferred input-live — the shield goes with it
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
            Logging.info("[CDPERF] chat held frames={0} ms={1} why={2}", frames, ms, why);   // ★ G-1 — TEMPORARY, retire with the set
        }

        /** ★ S12 E (#1267, V-26): after a candidate release, the grounds come back only when the native chat WebView has
         *  DRAWN its current content. ★ #46 r1 (R1-MAJOR-2) + r2 (m-2): a self-invalidate read through View.IsDirty proved
         *  nothing (the forced invalidate and the traversal that cleans it run in the same frame, after our frame callback).
         *  So: at start the wait posts the WebView's own visual-state callback (`ready` = Chromium has the current DOM
         *  state for the NEXT draw) and registers an OnDrawListener on the view's tree (the probe's S11DrawL); when the
         *  callback completes it invalidates the view, and only a real tree DRAW counted after `ready`, plus
         *  GroundAfterDrawFrames frame callbacks after that draw, ends it (S11ChatRules.groundStep). GroundCapMs is the
         *  backstop, on the frame loop AND on a timer (no frames — screen off, no Choreographer — never leaves a hole).
         *  MAIN THREAD. Exactly once; the listener is removed at the end. A newer hold of the same stage (deferredOwns
         *  false) owns the grounds itself, so this wait then writes nothing. The grounds come back on a close too (the
         *  #248 backing — never a hole). The [P1] line names the path (why) and whether the callback came (rdy=). */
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

        /** ★ S11 C: the CANDIDATE hold. At start it pushes `paintAck` to the held chat (the shell answers `ixian:painted`
         *  after two rAFs — a frame Chromium produced for the now-visible view) and counts Choreographer frames; it
         *  releases AckFrames frame(s) after the answer (S11ChatRules.holdStep), or at the cap. ★ S11 C2 (#1263, R1-m1): an
         *  `ixian:painted` before Choreographer frame AckMinFrames is NOT the answer (S11ChatRules.ackStep — stale, counted
         *  on the release line as stale=, the accepted answer's frame as ackf=). The visual-state callback
         *  is still posted, only to report vsc= on the release line. `window.paintAck` = a guarded reference: an older
         *  shell without the handler gets executeUiCommand(undefined) → "not a function", ignored — the hold then ends at
         *  the cap (today's worst case). Exactly once; fixed words + integers only. */
        private sealed class S11PaintHold
        {
            private readonly PreloadOp op;
            private readonly int capMs;
            private readonly Action<int, long, string, bool, int, int> onEnd;   // frames, ms, why, vscSeen, ackAt, staleAcks
            private readonly long t0 = System.Diagnostics.Stopwatch.GetTimestamp();
            private int frames = 0;
            private volatile int ackAt = -1;     // the frame count when the answer arrived (-1 = not yet)
            private int staleAcks = 0;           // ★ S11 C2: painted signals heard before AckMinFrames (not the answer)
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

        /** ★ S11 C [P1] — TEMPORARY, retire with the [P1] set (dev builds only; null otherwise). One `hold frame` line per
         *  Choreographer frame from the hold start to ProbePostFrames frames after the release (60 frames at most): rel=
         *  held/released, od= the window's onDraw passes (a ViewTreeObserver listener on the chat WebView's tree), dirty=
         *  the WebView's isDirty(). No PixelCopy, no read of content. Plus the `hold release` tick line. */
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

            /* ★ S11 C2 (#1263, R1-m5): the listener was added to the VTO captured at start; when that one is dead (a floating
             * VTO merged into the window's at attach, or a re-parent) the listener lives on the view's CURRENT observer —
             * remove it there too (removing an absent listener is a no-op), each in its own try. */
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

        /** ★ S16 (#1294 (c)): remove the hold-tap shield (addHoldShield, Android) — idempotent, every platform compiles it (the
         *  close and swap-out sites are shared code; elsewhere holdShield is always null). Main thread. */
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
                /* ★ S16 #46 r1 (R3 n1): a failed Remove (a disposed host handler) must not leave a Clickable view eating every
                 * tap in that column — the shield goes inert where it stands. */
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

        /* ═══ ★ S14 (#1283, Damir 13C-SWAP) — CHAT INFO RIDES THE CHAT → GROUP SWAP (Android, full screen) ═══
         * Before: chat → chat info → a shared group closed chat info first (it slid out over the OLD chat) and then opened the group
         * (the held swap of #1277) — the old chat showed in between. Now chat info stays on glass until the group chat has DRAWN:
         *   ARM   ContactDetails' `ixian:openChat:` → rideNextChatSwap (info = the top overlay, full screen, a live chat under it,
         *         no navigation in flight) instead of popPageAsync; a one-shot `rideAlong` with a 2 s timeout.
         *   KEEP  HomePage.onChat closes every ContactDetails before it opens a chat (closeContactDetailsOverlays → removePage):
         *         the FIRST removePage of the armed info is skipped (rideKeeps); a second one closes it as usual.
         *   COLD  pushSpareChat refuses while a ride is armed (`order`): the warm spare's stage may sit BEFORE chat info in the
         *         grid and would draw under it; the cold path appends the new stage LAST (on top). Children are never reordered
         *         (a Remove / Insert re-parents the WebView = the 12-FLASH blink).
         *   OWN   pushPageLoaded's staging (rideStaged): only the held chat → chat swap (deferredStale) of the armed navKey with
         *         column < 0 owns the ride; any other chat push drops it.
         *   TAKE  the present's deferred sweep (takeRide): the info becomes the swap's `rider` — swappedOut, input-dead, on glass
         *         above the old chat, below the new (transparent-grounds) chat.
         *   SETTLE closeDeferredStale (the new chat's grounds are back = S12GroundWait saw the WebView draw) → settleRider: the
         *         rider closes INSTANTLY (no slide), before the old chat (so the old chat's onOverlayClosed finds no info pane).
         *         Back during the hold (the new chat closing): the rider is restored input-live on top when the topmost open
         *         chat is still below it (the old chat, restored by the #1277 r2 rule), else closed. A 3 s backstop settles a
         *         rider whose grounds never came back.
         *   DROP  every path that does not reach TAKE (timeout · another chat push · a cancelled / superseded staging · the info
         *         or the old chat gone) → the old close (closeOverlay(info, slideOut: true) = popPageAsync), once: a closing or
         *         removed info is never closed again. No path leaves chat info stranded.
         * The new chat's own close hook (HomePage.onOverlayClosed: "a closed chat closes its info panes") runs with the rider
         * bracketed by `keepThroughHook`, so backing out of the new chat does not close the info the user returns to.
         * Fixed-word [P1] lines (dev only): ride armed | keep why= | take | drop why= | back why= | closed why=. Main thread. */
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
        private const int RideSettleBackstopMs = 3000;

        /** ★ S14 (#1283): arm the ride for `info` (a ContactDetails overlay) and the chat push keyed `navKey`. True = armed: the
         *  caller must NOT close the info (the ride closes it, or falls back to that close). False = close it the old way. */
        public static bool rideNextChatSwap(SpixiContentPage info, string navKey)
        {
#if ANDROID
            RideAlong ride;
            lock (preloadLock)
            {
                PreloadOp? op = overlayStack.Find(o => o.target == info);
                int at = op == null ? -1 : overlayStack.IndexOf(op);
                PreloadOp? chatUnder = at > 0 ? overlayStack.GetRange(0, at).FindLast(o => o.target is SingleChatPage && !o.closing) : null;
                /* #46 fix r1 (R1 MINOR-2): a None-mode info (inputFixed: no container) is refused — the rider must go input-dead
                 * during the hold, and an input flip without a container re-parents its WebView. */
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

        /** ★ S14 (#1283): drop the ride `only` (null = whichever is armed) — chat info closes the old way, unless it is already
         *  closing / gone. Idempotent: the slot is taken under the lock, a taken ride is never dropped. */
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

        /** #46 fix r1 (R1 MINOR-4): a ride timer fired. The 2 s timeout drops only an UNOWNED ride; an owned one is ended by its
         *  owner (takeRide / rideCancelled) and only the backstop may still drop it (S11ChatRules.rideTimeoutDrops). */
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

        /** ★ S14 (#1283): removePage on the armed info, once (HomePage.onChat's closeContactDetailsOverlays), or on a rider while
         *  the swap's own close hook runs → kept. */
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

        /** ★ S14 (#1283): a chat push is staging (Android, pushPageLoaded). `qualifies` = it is a held chat → chat swap in the
         *  full-screen layout. Owns the armed ride when it also carries the armed navKey; otherwise the ride drops. */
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

        /** ★ S14 (#1283): the owner's staging was cancelled (superseded, abandoned) → the ride drops. */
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

        /** ★ S14 (#1283): the held swap `op` presents and has deferred `stale` (the old chat) — the owned ride's info becomes its
         *  rider: on glass, input-dead (swappedOut), closed with the old chat by settleRider. Main thread. */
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
            try { rider.stage.InputTransparent = true; } catch (Exception) { }   // permanent container (a None-mode info never rides) + no cascade: no re-parent
            P1Perf.line("ride take");
            Task.Delay(RideSettleBackstopMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() => settleRider(op, "backstop")));
        }

        /** ★ S14 (#1283): the rider's end, once (held.rider is taken under the lock). The swap completed → close it instantly.
         *  The new chat is closing (back during the hold) → restore it, input-live, when the topmost open chat is still below it
         *  (it covers the chat it describes again); otherwise close it. A rider already closing / gone is left alone. */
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
            /* #46 fix r1 (R3 MAJOR-1): the decision AND its effects are the pure rule (CSH S14OverlayTests); every bit applied. */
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

        /** ★ S13 (#1277): close the old chat(s) a HELD swap kept on glass — once, when the new chat's grounds come back (main
         *  thread). If the new chat started closing during the hold (the user went back), the old chat stays: it is where the
         *  user returns to. */
        private static void closeDeferredStale(PreloadOp held)
        {
            settleRider(held, "deferred");   // ★ S14 (#1283): the chat info that rode this swap — first, before the old chat closes
            List<PreloadOp>? stale = held.deferredStale;
            held.deferredStale = null;
            if (stale == null || stale.Count == 0)
            {
                return;
            }
            if (held.closing)
            {
                /* #46 r1 m2: the user left the new chat during the hold — the old chat is where they return to: input-live again
                 * and re-selected (the new chat's present had already selected the new row). */
                PreloadOp back = stale[stale.Count - 1];
                /* #46 r2 #1: only when the old chat is still open, not closing, and the TOPMOST chat (a double back, a tab sweep or a
                 * third chat opened inside the hold must not bring it back). */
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

        /** ★ G-1: true when the present was taken over by the hold (Android, holdUntilDrawn); false = reveal as before.
         *  A method, not an `#if` inside the else-if chain, so every platform parses the same chain. */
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

        private static void revealStage(PreloadOp op)
        {
            double slideFrom = 0;
            if (op.slideIn)
            {
                slideFrom = op.stage.Width > 0 ? op.stage.Width
                    : (op.host.Width > 0 ? op.host.Width : 0);
            }
            /* ★ #1166 lever 7: a host that animates this overlay's COLUMN (the desktop info pane) takes the travel;
             * the stage keeps the clock, the curve and the input rules of slideStageIn (Width: fade only · Push:
             * opaque, full pane-width travel). Asked only for a sliding op; any failure = today's slide. */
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
                op.stage.TranslationX = slideFrom * SlideTravel;   // ★ Session I hybrid: 40% travel
                op.stage.Opacity = 0;                              // …and a fade from 0 (slideStageIn ramps it)
                _ = slideStageIn(op);
            }
            else if (tryHoldUntilDrawn(op))
            {
                // ★ G-1 (Android spare chat): shown with transparent grounds; input-live when the hold ends, never before
            }
            else
            {
                op.stage.Opacity = 1;
                /* ★ #46 A3: NO animation on this path — the stage is fully visible in this
                 * same frame, so it becomes input-live in this same frame. Every reveal ends
                 * input-live: this branch immediately, the slide branch at SlideInputDeadMs
                 * through `liftStageInput`, with slideStageIn's `finally` as the belt behind it
                 * (r3 R3-6: this used to name the `finally` as the slide branch's clear, which
                 * r2 R2-2 retired to a belt). REVERSAL: drop this line and every non-sliding
                 * overlay (all desktop presents, the parked Account re-present) is permanently
                 * untappable. */
                op.stage.InputTransparent = false;
            }
        }

        /* ★ #46 r2 R2-2: the SHORT half of the input block — see SlideInputDeadMs. Runs beside
         * the animation, never awaited by it. Marshalled explicitly rather than trusting the
         * captured context, because the value being written is a UI property and this
         * continuation is the one place in the entry path that is not already on the UI
         * thread by construction. `op.closing` is re-read INSIDE the marshalled body: an exit
         * that started during the 32 ms owns the stage's flags, exactly as the `finally`
         * below assumes. */
        private static async Task liftStageInput(PreloadOp op)
        {
            try
            {
                await Task.Delay(SlideInputDeadMs);
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    try { if (!op.closing && !op.swappedOut) { op.stage.InputTransparent = false; } } catch (Exception) { }   // #46 fix r1 (R1 NIT-2): a swapped-out stage (a rider) stays input-dead
                });
            }
            catch (Exception) { }
        }

        private static async Task slideStageIn(PreloadOp op)
        {
            var stage = op.stage;
            _ = liftStageInput(op);   // ★ #46 r2 R2-2: input-live ~2 frames in, not 300 ms in
            try
            {
                await Task.WhenAll(
                    stage.TranslateTo(0, 0, ScreenSlideInMs, ScreenSlideEasing),
                    stage.FadeTo(1, ScreenSlideInMs, ScreenSlideEasing));   // ★ Session I hybrid: slide + fade, one clock
            }
            catch (Exception ex)
            {
                Logging.warn("Overlay slide-in failed: " + ex);
            }
            finally
            {
                /* ★ L8: do NOT reset a stage that is already sliding OUT. A back press
                 * inside the 220 ms open window aborts this animation, and MAUI completes
                 * the aborted task — so this `finally` would post TranslationX = 0 into the
                 * middle of the exit and snap the panel fully back for one frame. The exit
                 * path resets the translation itself once the teardown completes. */
                if (!op.closing)
                {
                    try { stage.TranslationX = 0; stage.Opacity = 1; } catch (Exception) { }   // ★ hybrid: the fade settles too
                    /* ★ #46 A3 + r2 R2-2 — THE BELT, NOT THE CLEAR THAT MATTERS.
                     * liftStageInput has normally already cleared this at SlideInputDeadMs
                     * (32 ms), which is where the fix actually lives; round 1 had ONLY this
                     * line, and that made every sliding overlay input-dead for the full 300 ms.
                     * This stays because it runs on completion AND on abort (it is in the
                     * `finally`), so a slide that faults, a starved timer or a dropped
                     * main-thread post still leaves a tappable page — the one outcome worse
                     * than a mis-delivered tap is a stage nobody can touch. Both writes set the
                     * same flag to the same value, so they cannot disagree. `!op.closing`
                     * guards it for the same reason it guards the translation reset: an op
                     * aborted BY the exit is about to be torn down and the exit owns its flags.
                     * REVERSAL: delete this line and a faulted or starved entry leaves the
                     * overlay input-dead for ever. */
                    if (!op.swappedOut)   // #46 fix r1 (R1 NIT-2): a stage taken as a rider inside the slide stays input-dead
                    {
                        try { stage.InputTransparent = false; } catch (Exception) { }
                    }
                }
            }
        }

        private static void cancelPreload(PreloadOp op)
        {
            /* ★ S16 (#1320 F2) backstop: a staging LOCK is never cancelled — it presents on its own path (ready or
             * timeout, presentPreload), whatever superseded it. */
            if (op.modalMode && op.target is LockPage)
            {
                Logging.warn("cancelPreload: a staging lock is not cancelled");
                return;
            }
            if (!op.tryFinish())
            {
                return;
            }
            rideCancelled(op);   // ★ S14 (#1283): a cancelled ride owner → chat info closes the old way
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
                        // Re-GENERATE (re-localize) instead of Reload(): the boot theme is
                        // substituted into the generated page (*SL{SpixiThemeName}), so a
                        // raw Reload after an appearance/OS-theme change would resurrect
                        // the stale theme (audit m1). Also refresh the native surface —
                        // reloadAllPages fires exactly on such theme changes.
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

        /* ★★ Session K — THE LOCALIZED DOCUMENT IS COMPUTED ONCE, NOT ON EVERY OPEN (Damir:
         * "opening a chat must be faster"). generatePage ran on the UI thread inside every
         * page constructor: on Android it streamed the 640 KB chat.html line by line
         * (Trim + Contains per line, 11 700 lines) into a new string; on Windows it re-READ
         * and re-WROTE `ll_chat.html` to disk. The result is identical every time the
         * dictionary is identical — so it is cached per (file, SpixiLocalization dictionary
         * version).
         *
         * ★★ #46 A6 — WHY THIS CACHE IS SAFE, STATED CORRECTLY. The previous wording claimed
         * the carriers (LaunchBootView / LockAuthPending / devMode / the theme name) "are all
         * written right before their page's generatePage". THAT IS FALSE for three of them:
         * SettingsPage writes SpixiThemeName and deliberately does NOT reload
         * settings.html; the devMode toggle is flipped at runtime on a document that is
         * already live; and AndroidInsetTop's authoritative write arrives from the insets
         * listener, long after the shell was generated. The argument that IS true, and the
         * only one this cache needs: EVERY mutation of the dictionary bumps the version
         * (`SpixiLocalization.addCustomString` / `loadLanguage`), and a bump invalidates the
         * WHOLE map by construction — so no CACHED document can outlive a carrier change.
         * The three late carriers are pre-existing LIVE-document staleness, owned by the
         * shells' own push paths (a `setTheme` / `setDevMode` / `setInsetTop` verb over the
         * bridge), not by this cache. Adding the cache did not create them and removing it
         * would not fix them.
         *
         * Windows: the file is rewritten only when its cached version differs — a fresh
         * process starts empty, so the first open of each page still writes it (#663: the
         * write is what makes `ll_*.html` exist beside the exe's html folder at all). */
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, (int version, string html)> localizedHtmlCache = new();
        private static readonly System.Collections.Concurrent.ConcurrentDictionary<string, int> localizedFileVersion = new();

        public WebViewSource generatePage(string html_file_name)
        {
            /* ★ S16 (#1311 (a)): a document generated while the baked *SL{SpixiThemeName} disagrees with the live theme starts in
             * the wrong theme (the "System shows the wrong theme" candidate). Logged only then; fixed words only. */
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
                /* ★ #46 A5 — STORE ONLY IF THE DICTIONARY DID NOT MOVE UNDER US.
                 *
                 * ⚠ r2 R2-3 — THIS DOCBLOCK USED TO STATE A FALSE HISTORY, and that is itself
                 * a defect by this project's rule. It claimed the pre-fix store "filed a
                 * document built from the OLD dictionary under a key that claims the NEW one,
                 * and would then be served to every later open until the next bump". Check
                 * `git show HEAD:Spixi/Utils/SpixiContentPage.cs:3206`: the old line was
                 * `localizedHtmlCache[html_file_name] = (version, html);` where `version` is
                 * the value READ AT ENTRY (`:3192`). A mid-compute bump therefore tagged the
                 * entry with the OLD version — conservatively STALE, not falsely fresh — and
                 * the reader's `cached.version == version` above rejected it on every later
                 * open. It could never be served. There was no mislabelled-forever entry.
                 *
                 * WHAT THIS GATE ACTUALLY BUYS, which is real but smaller: two threads can
                 * reach this line for the same file across a bump. Without the gate the SLOW
                 * one (entered at V) can store (V, htmlOld) OVER the fast one's (V+1,
                 * htmlNew) — and the cost of that is a WASTED RECOMPUTE on the next open,
                 * because the stale tag is what the reader checks. With the gate the loser
                 * simply does not write. So this is a cache-efficiency guard, not a
                 * correctness one; the correctness was already in the version TAG.
                 *
                 * The freshly computed `html` is still handed to THIS WebView either way — it
                 * is at worst one carrier behind, which is the pre-existing live-document
                 * staleness the shells' push paths own (see the docblock above).
                 * REVERSAL: store unconditionally; a bump that races one localize can then
                 * displace a newer cached document with an older one and the next open pays
                 * for a localize it should not have needed. */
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
                    /* ★★ #46 A1 (MAJOR) — FRESHNESS IS GATED ON THE WRITE, NOT ON File.Exists.
                     *
                     * DEFECT: this used to call the void `localizeHtml` and then trust
                     * `File.Exists(localized_file_path)`. On Windows `getAssetsPath()` is
                     * `AppDomain.CurrentDomain.BaseDirectory`, so when `<exe>\html\<file>` is
                     * missing the localize logs and returns WITHOUT WRITING — but
                     * `ll_<file>.html` from a PREVIOUS build is still sitting in
                     * `Documents\Spixi\html`, a folder that survives every wipe. File.Exists
                     * said "fresh", the map cached that verdict for the whole process, and the
                     * WebView was handed a STALE document that looks completely normal (the
                     * observed symptom: a LIGHT Account pane under a dark system theme).
                     *
                     * PREVENTS: a stale document being certified fresh, and a
                     * never-deployed page being served as `ERR_FILE_NOT_FOUND` with one
                     * quiet log line. The two cases are now told apart IN THE LOG, because
                     * they have completely different fixes.
                     *
                     * ⚠ DEGRADE, NEVER THROW. generatePage runs on the UI thread inside page
                     * constructors — including LaunchPage's. A throw here makes the app
                     * unlaunchable on any machine missing one shell, which is strictly worse
                     * than the bug being fixed. Every fallback below is wrapped.
                     *
                     * REVERSAL: gate on `File.Exists(localized_file_path)` again and delete
                     * the fallback; Windows returns to certifying a previous build's document
                     * as this build's, silently, once per process. */
                    bool wrote = SpixiLocalization.localizeHtml(assets_file_path, localized_file_path);
                    if (wrote && SpixiLocalization.getDictionaryVersion() == version)
                    {
                        localizedFileVersion[html_file_name] = version;   // ★ #46 A5: only a document still matching the LIVE dictionary is fresh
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
                        WebViewSource? fallback = generateFallbackPage(html_file_name, assets_file_path, stalePresent);   // ★ r3 R3-6: rung ② returns null by contract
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

        /* ★★ #46 A1 (③ degrade, do not throw) — THE FALLBACK LADDER for a page whose
         * localized file could not be written.
         *
         * ① The STREAM overload that already exists in generatePage's Android branch:
         *    `SPlatformUtils.getAsset` + `SpixiLocalization.localizeHtml(Stream)` into an
         *    `HtmlWebViewSource`, with `BaseUrl = getHtmlBaseUrl()` so css/js/img
         *    subresources are meant to resolve out of the user's html folder. This produces a
         *    CORRECT, freshly localized document with no disk write at all.
         *    ⚠ r2 R2-5 — WHICH CASE THIS RUNG IS ACTUALLY LIVE FOR. `getAsset` on Windows is
         *    `FileSystem.Current.OpenAppPackageFileAsync`, which resolves under the SAME
         *    `BaseDirectory` that `getAssetsPath()` returns (Platforms/Windows/
         *    SPlatformUtils.cs:19-33). So in the HEADLINE case this ladder exists for —
         *    `<exe>\html` never staged — rung ① re-opens the file that just came back
         *    missing and can only throw. It stays because it IS live for the other case the
         *    error line above names: the source is present and the TARGET (Documents\Spixi\
         *    html) is unwritable — a locked, read-only or roaming-profile folder.
         *    ⚠ RESIDUAL, stated rather than asserted: `getHtmlBaseUrl()` returns
         *    `Config.spixiUserFolder + "/html/"`, a bare `C:\…\html/` filesystem path and
         *    not a `file:///` URI. Whether WebView2 resolves subresources from a BaseUrl in
         *    that form is UNVERIFIED IN-TREE. If it does not, this rung still renders the
         *    document's markup and text — which is what makes it worth keeping — but its
         *    css/js may not load. Verify before claiming otherwise.
         * ② If the asset cannot be opened either and a previous build's `ll_` file exists,
         *    return null so the caller serves that URL — stale beats nothing, and the error
         *    line above already named it as stale.
         * ③ Otherwise a small BUILT-IN error page naming the missing file. A visible,
         *    self-explaining page beats `ERR_FILE_NOT_FOUND` and beats a stale one.
         *
         * ⚠ THE ERROR PAGE IS THEME-NEUTRAL AND LOCALIZATION-FREE ON PURPOSE. It is the page
         * you get when localization is what failed, so `*SL{}` cannot be trusted; and the
         * theme carriers travel through the same substitution, so it cannot be themed either.
         * White text on a mid-grey ground reads on both a light and a dark device.
         *
         * REVERSAL: return null unconditionally and generatePage hands the WebView the URL
         * regardless — the never-deployed page is `ERR_FILE_NOT_FOUND` again and the
         * previously-deployed one silently serves the last build's document. */
        /* ★ r3 R3-6: `WebViewSource?`, because rung ② RETURNS NULL by contract ("serve the
         * previous build's URL instead") and Spixi.csproj:20 turns `<Nullable>enable</Nullable>`
         * on. The `?` puts the ladder's "null means serve the URL" rule in the SIGNATURE, where
         * a caller reads it, instead of only in the docblock above (CS8603 at the two `return
         * null`s and CS8600 at the caller's local, otherwise). */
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
                            BaseUrl = SPlatformUtils.getHtmlBaseUrl()   // subresources still resolve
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
                // ② stale beats nothing — the caller's URL source is the last resort that still renders.
                Logging.error("generatePage: falling back to the PREVIOUS BUILD's ll_" + html_file_name + " — it may be out of date.");
                return null;
            }
            // ③ a page that explains itself.
            /* ★ #46 r2 R2-5: every rung names itself in the log. ① logs "served … from the
             * in-memory stream fallback", ② logs "falling back to the PREVIOUS BUILD's ll_",
             * and this is ③. Before this, the line ABOVE the ladder ended with "Falling back
             * to in-memory localization." for every outcome including this one — ixian.log
             * asserted a rung that, in the headline case, structurally cannot have served. */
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

        /* ★ Session Safety #46 r1 (R2 MAJOR-2, P35): `nativeConfirm` = the call comes from SConfirm (the native confirm before a
         * destructive verb). Every OTHER alert is dropped while a confirm is on screen (answers false / completes at once, one
         * fixed log line), and is counted while it is up so SConfirm refuses to open over it — a page cannot stack OK-only
         * alerts around the confirm and walk a repeated tap onto the destructive button. Flag NativeConfirm OFF = as before. */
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
                            counted = SConfirm.tryNoteAlertOpened();   // ★ #46 r4: the drop test + the count in one step
                            if (counted == 0)
                            {
                                Logging.warn("[CONFIRM] an alert was dropped while a confirm is up");
                                tcs.TrySetResult(false);
                                return;
                            }
                        }
                        // Route via the ROOT page: overlay pages (#225) are not in the
                        // navigation tree, and DisplayAlert on an unattached page is lost.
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
                        // ★ Session Safety #46 r1 (R2 MAJOR-2): dropped while a native confirm is up; counted while up (see the
                        //   4-arg overload). The count ends when the alert's own task ends.
                        long counted = SpixiFlags.NativeConfirm ? SConfirm.tryNoteAlertOpened() : 0;   // ★ #46 r4: one step
                        if (SpixiFlags.NativeConfirm && counted == 0)
                        {
                            Logging.warn("[CONFIRM] an alert was dropped while a confirm is up");
                            tcs.TrySetResult(Task.CompletedTask);
                            return;
                        }
                        Task result;
                        try
                        {
                            // Route via the ROOT page (see 4-arg overload — overlay pages). ★ #46 r5 (NIT): resolved inside the
                            // try, so a throw here never leaves the count up.
                            Page alertHost = (Application.Current?.MainPage) ?? (Page)this;
                            result = alertHost.DisplayAlert(title, message, cancel);
                        }
                        catch (Exception)
                        {
                            if (counted != 0) SConfirm.noteAlertClosed(counted);   // ★ #46 r2 (m-2): a synchronous throw never leaves the count up
                            throw;
                        }
                        if (counted != 0)
                        {
                            long token = counted;
                            if (result == null)
                            {
                                SConfirm.noteAlertClosed(token);   // ★ #46 r4 (NIT-2): no task, nothing to wait for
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

        /* Q4-③ (#270): the per-page displayCallBar / hideCallBar / displayAppRequests
         * pushes are GONE — call state presents on the ONE native CallPage surface
         * (see broadcastCallState above), and the 4-arg MINI-APP session-request
         * card was dead traffic: legacy never rendered it (spixi.js:247 is a
         * commented-out TODO) and every redesigned shell no-op'd it — the push
         * existed only to not throw. Mini-app session-request UX is a pre-existing
         * gap either way, now logged in the audit inventory instead of shipping
         * as invisible pushes into 13 WebViews per updateScreen tick. */

        public void onAppAccept(Address sender_address, string session_id)
        {
            byte[] b_session_id = Crypto.stringToHash(session_id);
            if (VoIPManager.hasSession(b_session_id))
            {
                // ★ review MINOR-1: a surface that receives no call state cannot ANSWER
                // a call either (the mini-app WebView must never touch the call surface).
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
                hostNav.PushAsync(app_page, Config.defaultXamarinAnimations);   // #225: works from overlay pages too
            }// TODO else error?
        }

        public void onAppReject(Address sender_address, string session_id)
        {
            byte[] b_session_id = Crypto.stringToHash(session_id);
            if (VoIPManager.hasSession(b_session_id))
            {
                // ★ review MINOR-1 (defense-in-depth, MAJOR-1's inbound twin): a surface
                // that never RECEIVES call state must not be able to ACT on it either —
                // a mini-app WebView can't see a session id, but it must not be able to
                // spam call teardown verbs at all.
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
                // C18 (#265): `refreshAppRequests` is a GLOBAL one-shot flag and the
                // FIRST page ticked (HomePage, stack-last under #225) used to consume
                // it — so an incoming ring never reached the conversation the user was
                // actually looking at. Clear the flag FIRST (re-entrancy: the broadcast
                // ticks other pages), then push the state to EVERY live WebView.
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
            attachKeyboardInsetObserver();   // iOS-29 r2 (#303): chat.html pages only, no-op elsewhere
#endif
#if ANDROID
            // ★ N73 (#391): coming BACK to a page never re-navigates its WebView, so
            // applyPlatformPageChrome does not run — without this the strip would keep
            // the colour of the page that just left (e.g. the fixed-dark lock screen
            // sitting above a light Home).
            // ★ AND-7 (#401, audit): run the WHOLE chrome pass, not just the strip repaint.
            // Since the root view no longer pads the top, the page's own padding and the
            // shell's --android-inset-top are what keep content clear of the status bar,
            // and both can be stale by the time a page is walked back to. This method
            // starts with the same setEdgeToEdge call, so nothing is lost.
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
                /* ★★ Session M — the present signal, accepted for EVERY page (the #766
                 * generalisation). Ordinal equality, no argument, no data: the whole verb
                 * is the word. It was handled in SingleChatPage's own onNavigating until
                 * this batch; that branch is gone, and the chat now overrides
                 * onPaintedSignal — one inbound path, no second copy to drift (#251/#288).
                 * Gated on hasGeneratedContent like the `ixian:cdping:` sibling: a mini-app
                 * WebView is a third-party document, so the exclusion is now ENFORCED here
                 * and not left to the fact that MiniAppPage holds no paint gate. */
                if (hasGeneratedContent)
                {
                    onPaintedSignal();
                }
            }
            else if (url.StartsWith("ixian:moment:", StringComparison.Ordinal))
            {
                /* ★ S17 F (#1340, 🟡 NEW verbs, P28, flag S17Moments): the Moment sheets' ask (`ixian:moment:<id>[:<arg>]`) and the
                 * home card note (`ixian:moment:card`). Only the pages that host a moment, never a mini-app WebView
                 * (hasGeneratedContent); SMoments validates the exact grammar (S17MomentRules.parseAsk) before reading further.
                 * ★ S19 F5 (MO-APP at Install): + App details — SMoments admits ONLY `app:<the page's own app id>` from it. */
                if (hasGeneratedContent && (this is HomePage || this is SingleChatPage || this is SettingsPage || this is ContactDetails || this is AppDetailsPage))
                {
                    SMoments.handleVerb(this, url);
                }
            }
            else if (url.StartsWith("ixian:cdping:", StringComparison.Ordinal))
            {
                /* ★ Session N [CDPERF] rtt — TEMPORARY (retire with the set, handoff ⑬):
                 * investigation 7 / #781. The JS→C# bridge is a CANCELLED NAVIGATION
                 * (src/bridge/native.js) and nothing had ever timed one round trip — the
                 * signal that gates the present (`ixian:painted`) rides it. The shell sends
                 * its own performance.now() as an integer token; this echoes it back through
                 * the normal push path (main thread → EvaluateJavaScript) and the shell
                 * measures the full loop. ASCII digits only, ≤16 of them — THAT filter is the
                 * whole guarantee: a digit string can never begin with "data:", so it can never
                 * take sendUiCommand's raw data-URI passthrough and always travels
                 * base64-encoded, never as shell text in a JS literal. Gated on
                 * hasGeneratedContent like every other inbound global verb: a mini-app WebView
                 * (third-party document, no `cdpong` global) must not be answered — a bare
                 * undefined global there throws before the dispatcher (#258). No state, no
                 * data, no effect on any page. */
                string token = url.Substring("ixian:cdping:".Length);
                if (hasGeneratedContent && token.Length > 0 && token.Length <= 16 && token.All(c => c >= '0' && c <= '9'))
                {
                    Utils.sendUiCommand(this, "cdpong", token);
                }
            }
            else if (url.StartsWith("ixian:copytext:", StringComparison.Ordinal))
            {
                /* ★★ #1028 (walk R.8 / R.9 / P.11, Mac + iPhone): the NATIVE copy. Spixi's own
                 * Copy never reached the system pasteboard from a file:// WKWebView — the async
                 * clipboard API is absent there and execCommand('copy') reported copies other apps
                 * could not paste. The shell sends `ixian:copytext:<token>:<base64url UTF-8>`
                 * (src/bridge/native.js `bridge.copy`); this writes it and answers
                 * `nativeCopyResult(token, "1"|"0")` so the shell's ✓ follows the NATIVE result.
                 *
                 * Security gate (docs/security-handover-gate.md, #1028):
                 *   · WRITE-ONLY — nothing here, or anywhere, reads the clipboard back.
                 *   · The text is only what the user tapped Copy on; the verb carries no path, no
                 *     command, and C# does nothing with it but hand it to the OS clipboard.
                 *   · Capped (64 000 chars, the composer's limit) and fully validated: a token of
                 *     ≤16 ASCII digits (the cdping filter — it can never start with "data:", so the
                 *     answer always travels base64-encoded) and a base64url payload.
                 *   · NEVER LOGGED — a failure logs the exception TYPE only.
                 *   · Refused for a mini-app WebView (!hasGeneratedContent): third-party code must
                 *     not be able to write the user's clipboard through us.
                 *   · ★ #1035 (#46 auditor A, MAJOR): C# cannot see a user GESTURE, so on iOS/Mac —
                 *     where the in-page path needed one — this is a gesture-less write for any script
                 *     in our shells, the chat WebView included (the "clipper" attack: swap a copied
                 *     payment address). Bounded, not closed: refused while the app is NOT in the
                 *     foreground (App.isInForeground — OnSleep also fires on desktop window
                 *     deactivation, #505), and rate-limited to ONE accepted write per
                 *     COPY_MIN_INTERVAL_MS across the process, so a script cannot poll-and-swap.
                 *     Android/Windows (Chromium) already allowed a focused page to write without a
                 *     gesture — parity there. The residual is on the gate row and in the security
                 *     review for the BE engineer. */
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
                    /* ★ #1036 (#46 r2 m2): a double tap on ONE Copy is refused by the rate limit, but its
                     * text IS on the clipboard — answer "1" for the SAME text (an honest ✓; a swapper
                     * gains nothing), "0" for a different one inside the window. */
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
                        recordCopied(copyNow);   // ★ #1037: only a write that SUCCEEDED can vouch for a double tap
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
                /* ★ S9 A3 D-04 (#1247, 🟡 a NEW verb, every page): `ixian:haptic:<click|long|success>` → a system haptic.
                 * The kind is an EXACT word (S9FixRules.hapticKind; unknown = ignored); nothing else rides the verb, nothing
                 * is answered. Refused for a mini-app WebView (!hasGeneratedContent: third-party code does not buzz the
                 * phone through us) and while the app is not in the foreground. Android: the decor view's own
                 * performHapticFeedback (CONTEXT_CLICK / LONG_PRESS — honours the user's system "touch feedback" switch and
                 * needs NO VIBRATE permission; MAUI's HapticFeedback.Perform calls Permissions.EnsureDeclared<Vibrate> and
                 * would throw without it). iOS: MAUI HapticFeedback (UIImpactFeedbackGenerator). Windows / Mac: a no-op.
                 * success = a click (no success haptic in MAUI). Never throws; nothing is logged per call.
                 * ★ S10 F4 (#1254): on Android a REFUSED view haptic falls back to the Vibrator (performHapticAndroid — VIBRATE is
                 * now declared) and every call writes one dev-only [P1] line (fixed words + integers). */
                if (hasGeneratedContent && App.isInForeground)
                {
                    string hapticArg = url.Substring("ixian:haptic:".Length);
                    performHaptic(S9FixRules.hapticKind(hapticArg), S10MediaRules.hapticWord(hapticArg));   // ★ S10 F4: the exact word too (probe + heavy click)
                }
            }
            else if (url.StartsWith("ixian:hangUp:"))
            {
                // ★ review MINOR-1: same inbound gate as onAppReject — a surface that
                // receives no call state (mini-app WebView) cannot end calls either.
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

        /** ★ S9 A3 D-04: the platform half of `ixian:haptic` (main thread — the verb handler runs there). `word` = the exact
         *  verb word (S10MediaRules.hapticWord: click / long / success) or null. */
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
        /* ★ S10 F4 (#1254): the decor view's performHapticFeedback returns false when the device / view refuses it (Damir's
         * phone: no buzz). Fallback ONLY then, and only while the user's "touch feedback" switch is not OFF (hfe = 0 → no
         * buzz, his rule; -1 = unknown): the Vibrator (API 31+ VibratorManager.DefaultVibrator, else the Vibrator service)
         * plays the PREDEFINED click (long / success = heavy click), API 29+ only (S10MediaRules.hapticFallback). Needs
         * android.permission.VIBRATE (a normal permission, AndroidManifest.xml). Never FLAG_IGNORE_GLOBAL_SETTING. */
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
                // ★ S10 F4 — TEMPORARY, retire with the [P1] set: fixed words + integers only
                P1Perf.line("haptic k=" + word + " ok=" + (ok ? "1" : "0") + " hfe=" + hfe.ToString(System.Globalization.CultureInfo.InvariantCulture)
                    + " sdk=" + sdk.ToString(System.Globalization.CultureInfo.InvariantCulture));
            }
            if (!S10MediaRules.hapticFallback(ok, hfe, sdk) || !OperatingSystem.IsAndroidVersionAtLeast(29))
            {
                return;
            }
            Android.Content.Context ctx = Spixi.SPlatformUtils.appContext();   // #573: the ONE context helper (throws → the caller's catch)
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
                // ★ S10 #46 r1 N2: API 33+ tags it as TOUCH feedback (the system applies the touch-feedback intensity / switch)
                vib.Vibrate(effect, Android.OS.VibrationAttributes.CreateForUsage((int)Android.OS.VibrationAttributesUsageType.Touch));   // ★ S10 build fix (#1259, CS1503 on Damir's build): CreateForUsage takes an INT in the net10.0-android binding; the enum value = USAGE_TOUCH (18); the UsageTouch int const is [Obsolete(error)]
            }
            else
            {
                vib.Vibrate(effect);
            }
        }
#endif

        /// <summary>★ #1028 — the cap on one native copy (chars). Mirrors NATIVE_COPY_MAX in native.js.</summary>
        public const int NATIVE_COPY_MAX = 64000;

        /// <summary>★ #1035 — the minimum time between two ACCEPTED native copies, process-wide. A person
        /// cannot tap Copy twice inside it; a script polling the clipboard to swap an address can.</summary>
        public const int COPY_MIN_INTERVAL_MS = 750;
        private static long lastCopyTicks = 0;
        /* ★ #1036/#1037: a SHA-256 of the last text a native copy WROTE (set only after SetTextAsync succeeded,
         * cleared when a new slot is taken) — the plain text is never kept (#46 r3 NIT-2), never logged. */
        private static string? lastCopiedHash = null;
        private static readonly object copySlotLock = new object();

        private static string copyHash(string text)
        {
            return Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(text)));
        }

        /// <summary>★ #1035 — true (and the slot taken) when no native copy was accepted in the last
        /// COPY_MIN_INTERVAL_MS. Environment.TickCount64 is monotonic (a wall-clock change cannot reopen it).
        /// ★ #1036/#1037 — on a refusal, <paramref name="sameAsLast"/> says whether the text equals the last
        /// SUCCESSFULLY written one (a failed or still-running write vouches for nothing).</summary>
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

        /// <summary>★ #1037 — the write succeeded: remember its hash for the double-tap answer.</summary>
        private static void recordCopied(string text)
        {
            lock (copySlotLock)
            {
                lastCopiedHash = copyHash(text);
            }
        }

        /// <summary>
        /// ★ #1028 — base64url (RFC 4648 §5, padding optional) → UTF-8 text, or null when the payload
        /// is empty, over the cap, not base64url, or not UTF-8. The alphabet check runs BEFORE any
        /// decode, so a malformed payload costs nothing and throws nothing.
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
        /* iOS-29 r2 (#303) — the NATIVE keyboard lever. The chat shell lifts its
         * composer above the soft keyboard via a CSS inset (--kb-inset); driving it
         * from visualViewport alone proved racy on-device (the first resize event can
         * fire before the keyboard geometry settles — the composer lifted only after
         * a few keystrokes re-triggered layout). UIKeyboardWillChangeFrame/WillHide
         * always carry the settled END frame, so the exact overlap is pushed into the
         * shell (window.__setKbInset — guarded, a no-op wherever undefined), which
         * latches to native values; its visualViewport machinery stays as the belt.
         * SCOPED to chat.html pages only (the one composer-over-keyboard surface).
         * MiniAppPage never sets loadedHtmlFileName, so third-party content is
         * structurally excluded (the security-review MAJOR #6 accretion class —
         * deliberately NOT added to that tally because it cannot reach mini-apps). */
        private NSObject? kbChangeObserver = null;
        private NSObject? kbHideObserver = null;
        private IDisposable? kbScrollPin = null;   // iOS-53 (#324): contentOffset pin while the keyboard is up

        /* iOS-53 (#324) — THE TOPBAR DIP. kb-probe on-device (2026-08-10, AI15):
         * with the keyboard summoned, WKWebView programmatically PANS its scroll
         * view to "reveal" the focused composer even though the shell's layout
         * keeps everything inside the viewport (trace: transient winScroll/
         * vvScroll events with DOM geometry pinned at 0, rAF starved through the
         * window). No in-page lever can win: a pre-lift applied synchronously at
         * focusin was still panned over (the decision predates DOM focus), and
         * iOS 26 WebKit rejects `interactive-widget` ("not recognized", live
         * console). On this page the pan is wrong BY CONSTRUCTION — fixed flex
         * column, overflow:hidden, inner scrollers only, so document offset 0 is
         * the only correct state (the shell already resets it reactively; this
         * pins it natively, frame-perfect). KVO on contentOffset while the
         * keyboard is up snaps any programmatic pan back to zero the moment it is
         * written; resetting re-fires KVO with (0,0), which passes the check —
         * no recursion. Same attach scope as the inset observer (chat.html only;
         * MiniAppPage never sets loadedHtmlFileName → mini-apps structurally
         * excluded), same docked-keyboard width guard. */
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
        /// ★★ #608 (device rows 5a / 5b / §2, 2026-08-27): the shells that publish
        /// `--kb-inset`. It used to be chat.html alone, and that is why the wallet Send
        /// screen and the account-create form sat under the keyboard with no way to
        /// reach what it covered — they never received a keyboard signal at all.
        /// ⚠ It is an ALLOW-LIST, not an "every page": a page that does not consume the
        /// inset gains nothing from being told about it, and each entry is one more
        /// document the observer has to be correct for.
        /// </summary>
        private static readonly string[] KEYBOARD_INSET_SHELLS = { "chat.html", "index.html", "intro.html", "call.html" };   // ★ #1074: the decline-with-message field

        protected void attachKeyboardInsetObserver()   // ★ #1074: protected — CallPage (an in-place stage, no OnAppearing) attaches it itself
        {
            if (kbChangeObserver != null)
                return;
            if (Array.IndexOf(KEYBOARD_INSET_SHELLS, loadedHtmlFileName) < 0)
                return;
            kbChangeObserver = UIKeyboard.Notifications.ObserveWillChangeFrame((sender, e) =>
            {
                try
                {
                    // End-frame is in screen coordinates; a dismissed keyboard sits at or
                    // below the screen bottom edge -> overlap 0. Points == CSS px in the
                    // WebView, so the value feeds the shell's --kb-inset unconverted.
                    var screen = UIScreen.MainScreen.Bounds;
                    // iPad floating/split keyboards deliver a NARROWER, mid-screen frame —
                    // the bottom-overlap math would compute a bogus inset AND latch the
                    // shell off its visualViewport belt (review MINOR-5). Docked keyboards
                    // span the full width; push only for those, let the belt handle the rest.
                    if (e.FrameEnd.Width < screen.Width)
                        return;
                    double overlap = Math.Max(0, (double)(screen.Height - e.FrameEnd.Y));
                    // iOS-53 (#324): pin BEFORE the inset push — WillChangeFrame precedes
                    // WebKit's reveal pan (probe: push t=59-91, pan t=75-115), so the pin
                    // is live when the first wrong offset is written.
                    // ⚠ #608: the iOS-53 scroll pin stays CHAT-ONLY. It exists for the
                    // message log's reveal pan; the shells joining the allow-list have
                    // never had it, and a page silently gaining a contentOffset clamp is
                    // exactly the kind of side effect that costs a review round.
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
                unpinKeyboardScroll();   // iOS-53 (#324): keyboard leaving — release the pin
                try { sendMessage("window.__setKbInset && window.__setKbInset(0)"); } catch { }
            });
        }

        private void detachKeyboardInsetObserver()
        {
            unpinKeyboardScroll();   // iOS-53 (#324)
            try { kbChangeObserver?.Dispose(); } catch { }
            try { kbHideObserver?.Dispose(); } catch { }
            kbChangeObserver = null;
            kbHideObserver = null;
        }
#endif

        /* ★★ V-5 (#46 loop 2026-08-29): #619 freed the UI thread while a bot room waits,
         * which made popPageAsync's THIRD branch reachable for the first time — a plain
         * Navigation.PopAsync on a page that was never pushed and has already been
         * Disposed. Before #619 the ceiling blocked the thread, so the user could not
         * act and the page was always staging or presented. This codebase has already
         * ruled the same fall-through a MAJOR once: the #328 comment in closeOverlay
         * describes it as the #272 pop-the-top class — it pops whatever IS on top,
         * which is someone else's screen.
         * Dispose set no flag anyone consulted. Now it does, and the check closes the
         * #328 residual for every caller rather than only this one. */
        /* ★★ Session T — THE FLAG NOW MEANS WHAT ITS READERS THINK IT MEANS.
         * It used to be set on the FIRST line of Dispose(), before the on-stack guard, so
         * it recorded "Dispose() was called at least once" — and `OnDisappearing` calls
         * Dispose() UNCONDITIONALLY. OnDisappearing fires when a page is merely COVERED,
         * not only when it is popped, so every page that had something pushed over it was
         * marked disposed for the rest of its life and nothing ever cleared it
         * (OnAppearing does not, and there is no other assignment).
         *
         * The three readers all treat it as "this page is dead", and none of them is:
         *   · popPageAsync's V-5 guard returns early — BACK STOPS WORKING on a page you
         *     have navigated away from and come back to.
         *   · ContactDetails:293 drops the deferred loadMembers.
         *   · ContactDetails:375 drops every roster CHUNK.
         * Reachable in three taps: HomePage pushes ContactNewPage / a scan page /
         * WalletSentPage / a mini-app over itself, and ContactDetails:817 pushes
         * WalletSentPage over ITSELF — open a contact, tap a transaction, come back, and
         * the member list is guarded out by a page that is on screen.
         *
         * The fix is that the assignment moved INSIDE the guard, so the flag now means
         * "the teardown actually ran, this page is really gone". V-5 is preserved exactly:
         * its repro is a page that was never pushed (staging, then abandoned), which is
         * OFF the stack, so the teardown runs and the flag is still set there.
         * ⚠ If the stack check itself throws, the flag stays false — the teardown lives in
         * the same try, so nothing was released, and claiming otherwise is the bug above. */
        private volatile bool disposed = false;

        /* ★ L10 (2026-08-31): read-only for subclasses. A page that defers work to a
         * LATER dispatcher turn has to ask whether it is still alive when that turn
         * arrives — presentPreload's abandoned branch disposes the target from the same
         * main-thread queue, and it was enqueued FIRST, so it can run in between.
         * sendUiCommand only swallows the resulting exception into the log. */
        protected bool isDisposed { get { return disposed; } }

        /* ★ [MEMDIAG] — TEMPORARY (Session T). Damir: Android kills the app after ~30
         * minutes at 511 MB on a Release build. The suspect is a leaked platform WebView,
         * and `memHeld` is the app's own count of pages still holding one — the SAME
         * quantity `adb shell dumpsys meminfo` reports in its footer as `WebViews:`. Two
         * independent measurements of one number is the discriminator:
         *   memHeld climbs with use and matches a climbing `WebViews:` → a WebView leak,
         *     and `skipped` names how many Dispose() calls the on-stack guard passed over.
         *   memHeld stays flat (3–4) while Native/Graphics climbs → NOT WebViews; stop
         *     looking here.
         * ⚠ RETIRE WITH THE [CDPERF] SET — one grep for MEMDIAG. */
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
                /* ★★ #1153 (session 5, the Windows white window): OnDisappearing calls Dispose() when a page is merely
                 * COVERED, and this guard only knew the navigation stack. A MODAL page (DevPage, SettingsPage.xaml.cs:340)
                 * covered by another modal (the incoming-call ring, CallPage.xaml.cs:952 — `hostOnTop` needs an empty
                 * ModalStack) lost its WebView while it stayed on the ModalStack; when the call ended it came back on top
                 * with no WebView = a white window. MAUI removes a popped modal from ModalStack BEFORE SendDisappearing
                 * (ModalNavigationManager.PopModalAsync), so a really-popped modal is still disposed here. */
                if (force || (!Navigation.NavigationStack.Contains(this) && !Navigation.ModalStack.Contains(this)))
                {
                    disposed = true;
                    pageLoaded = false;
                    messageQueue.Clear();
                    try { onTornDown(); } catch (Exception ex) { Logging.warn("onTornDown: " + ex.GetType().Name); }
#if IOS
                    detachKeyboardInsetObserver();   // iOS-29 r2 (#303)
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
                    /* The guard passed over this one: the page is still on the navigation
                     * stack, so it keeps its WebView — correct while it is alive, and a
                     * leak only if it is never Disposed again once it leaves. */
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
            // If THIS page is an OPEN OVERLAY (#225), "pop" = close the overlay; the
            // screen below was never detached, so nothing repaints.
            PreloadOp? overlayOp;
            lock (preloadLock)
            {
                overlayOp = overlayStack.Find(o => o.target == this);
            }
            if (overlayOp != null)
            {
                closeOverlay(overlayOp, true);   // #326: back-initiated → iOS slide-out
                return;
            }

            // If THIS page is still staging off-screen (load-then-move) and bails out
            // (e.g. the conversation's bot-not-ready path), cancel the preload instead
            // of popping the page the user is actually looking at.
            PreloadOp? op;
            lock (preloadLock)
            {
                op = activePreload;
            }
            if (op != null && op.target == this)
            {
                // Mark BEFORE trying to cancel: if the 4s timeout has already claimed the
                // present (its main-thread continuation is queued behind us), the flag
                // makes that continuation drop the page instead of showing it (M1).
                op.abandoned = true;
                cancelPreload(op);
                return;
            }

            // ★★ V-5: neither an open overlay nor a staging preload. A page that is
            // already DISPOSED was never pushed either, so PopAsync here would take the
            // screen the user is actually looking at. Repro: open a cold bot room, wait
            // for the blank present at ~4s, press back before 5s.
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
                long p1T0 = P1Perf.now();   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
                Page page = await Navigation.PopAsync(Config.defaultXamarinAnimations);
                p1Pop(page, p1T0);   // ★ P-1 (#1127) — TEMPORARY (null → `pop none`)
                if (page != null
                    && page is SpixiContentPage)
                {
                    await Task.Delay(200);
                    ((SpixiContentPage)page).Dispose();
                }
            });
        }

        /* ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: `pop <kind> ms=<PopAsync duration>` + the frame window. */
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
            // Overlay pages "pop to root" by closing every open overlay (#225) — the
            // host (HomePage) is the root and was never covered by the native stack.
            List<PreloadOp> overlays;
            lock (preloadLock)
            {
                overlays = new List<PreloadOp>(overlayStack);
            }
            if (overlays.Find(o => o.target == this) != null)
            {
                /* ★ L8: only the topmost slides — AND only when it is the ONLY one.
                 * With a conversation underneath, sliding the top for 220 ms while the layer
                 * beneath is torn down at t=0 shows the panel gliding across a bare chats
                 * list. Reachable from remove-contact and leave-group, both of which also
                 * raise an alert over the animation. Instant is honest there. */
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
                    long p1T0 = P1Perf.now();   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set
                    Page page = await Navigation.PopAsync(Config.defaultXamarinAnimations);
                    p1Pop(page, p1T0);   // ★ P-1 (#1127) — TEMPORARY (null → `pop none`)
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
            // #225: an OPEN OVERLAY is not in the navigation tree — removing it means
            // closing the overlay (detaches its stage + disposes); Navigation.RemovePage
            // on a detached page would no-op/throw and leave a dead frame in the grid.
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
                        return;   // ★ S14 (#1283): chat info rides the chat → group swap (its close is the ride's)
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

        /* D-5/N26 (#366): ONE relation truth for the member-sheet pushes
           (SingleChatPage addThem/addContact · ContactDetails addMember).
           C# computes it where it builds the push — the shell has no contact
           roster (frozen bridge). Values: contact | pending | none | self;
           "" = unknown (the shell treats "" as none and hides money actions). */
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
                // R2 (#371, the #366 copy follow-up): RequestReceived gets its own
                // token so the badge can say "Request received" instead of the lie
                // "Request sent". Same safety class as 'pending': no request button,
                // no money actions. An OLD shell treats the unknown token as '' →
                // unknown → it may show a request button; shells and exe ship
                // together, so the skew exists only in stale-artifact dev runs.
                if (fr.state == FriendState.RequestReceived) return "pending-in";
                // RequestSent AND every legacy non-Approved state land here: no
                // request button, no money actions — the honest safe bucket.
                return "pending";
            }
            catch (Exception ex)
            {
                Logging.warn("contactRelationFor: " + ex.GetType().Name);
                return "";
            }
        }

        /* N26 (#366): the GUARDED send-contact-request, shared by SingleChatPage and
           ContactDetails (the member sheet opens on both surfaces). Body lifted
           verbatim from SingleChatPage's ixian:sendContactRequest case (#334
           AND-17): self guard · pendingDeletion heal · already-exists alert ·
           addFriend + sendContactRequest + the requestAddSent marker. The address
           payload rides the WebView URL and is peer-influenced → parse inside
           try/catch (the #248 kick/ban A-4 rule: never throw in onNavigating). */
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
            // #334 loop MINOR-5: self guard (mirror ContactNewPage:174-178).
            if (address.SequenceEqual(IxianHandler.getWalletStorage().getPrimaryAddress()))
            {
                // #336/#337: friendly title + ?? fallbacks (hidden-locale _SL null).
                displaySpixiAlert(SpixiLocalization._SL("contact-self-title") ?? "That's your address", SpixiLocalization._SL("contact-new-invalid-address-self-text") ?? "The address you have entered is your own address.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
                return;
            }
            // #334 AND-17(a): heal pendingDeletion, surface already-exists.
            Friend existing = FriendList.getFriend(address);
            if (existing != null && existing.pendingDeletion)
            {
                FriendList.removeFriend(existing);
                SReactionFlags.clear(existing.walletAddress?.ToString());    // #46 r1 A-M3 (#1148 (4)): the re-added contact starts without the old heart
                SAppDeclines.clear(existing.walletAddress?.ToString());   // ★ S8 r4
                SentSweepOnForget.forget(existing.walletAddress?.ToString());   // ★ S9: the joined rows, played clips and photo groups leave with it too
                CoreMessageWriter.arrivals.forgetAddress(existing.walletAddress.ToString());   // ★ P0 #1155: the re-added contact starts with no kept arrival
                SNotificationPrefs.forgetContact(existing.walletAddress?.ToString());   // ★ S15 (O-06, #1293): the re-added contact starts unmuted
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
                    SRequestIgnore.remove(address.ToString());   // ★ #985 (r3): the user's own request is their latest word — take it off the ignore list BEFORE the send (a throwing send must not leave it listed)

                    UIHelpers.shouldRefreshContacts = true;

                    StreamProcessor.sendContactRequest(new_friend);
                    // #334 AND-17(b): stamp the outgoing request (M5 row + Requests chip).
                    HomePage.writeRequestSentMarker(address);   // #572 ①: the marker must not count as unread
                    if (new_friend.approved)
                    {
                        CoreProtocolMessage.resubscribeEvents();
                    }
                }
            }
        }
    }
}