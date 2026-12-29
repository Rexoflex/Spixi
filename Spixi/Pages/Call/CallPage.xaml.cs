using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Graphics;   // Color, Colors, Point (ImplicitUsings is off in this project)
using Spixi;
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.VoIP;
using System;
using System.Linq;
using System.Threading.Tasks;
using System.Web;
#if WINDOWS
using Microsoft.Maui.Platform;   // ToWindowsColor (webViewDefaultGround)
#endif

namespace SPIXI
{
    /* The one call surface of the app, native and presented by C#. Each pane is its own WebView, so a ring that a
     * page draws could cover only its own pane; this page is staged over the overlay host, across every column,
     * and C# pushes the name and the avatar from the Friend. It has its OWN WebView and script context, and no
     * other page gets a call push. One WebView, three modes: ring (an incoming call, over the whole window; Back
     * does not close it), full (the expanded call; Back minimises) and bar (the minimised card below the top bar;
     * the app around it stays in use). A lock ALWAYS wins over a call surface: see lockUp. */
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class CallPage : SpixiContentPage
    {
        public const int Z_CALL_SURFACE = 100;       // above the overlays (0), below a lock (200)

        private static readonly object callLock = new object();
        private static CallPage? current = null;

        /* The LIVE call surface, for the theme sweep. On the usual path this page is a ContentView in the grid of
         * the overlay host: it is in no NavigationStack, ModalStack or overlay stack, so
         * UIHelpers.getLiveShellPages cannot find it there and takes it from here. Read only: it never makes
         * a page. */
        public static CallPage? getLiveSurface()
        {
            /* Read under callLock, as every reader of `current` in this file: hideSurface sets it to null
             * under the lock before any Dispose, so a read with no lock could give a page in its teardown. */
            lock (callLock)
            {
                return current;
            }
        }
        private static Border? callStage = null;   // the in-place path only (null with the modal fallback); a Border, so that the minimised CARD has round corners
        /* The minimised call is a floating CARD below the top bar, so that the user can use the app in a call.
         * The expanded view ("full") is the same stage over the whole window, as the ring.
         * cardHeightDip must equal --call-card-h of call.html: the page lays the card out at that height from the
         * top and reports "painted" at once, so a change of one without the other leaves a strip or cuts the
         * card. A test reads both. */
        private const double cardHeightDip = 64;
        private const double cardGapDip = 8;          // air between the app's top bar and the card
        private const double cardSideDip = 12;        // phone: side inset
        private const double cardWidthDip = 380;      // desktop: card width (right-aligned)
        private const double appTopBarDip = 56;       // tokens.css --layout-bar-top
        private const double cardRadiusDip = 16;
        /* Each change of a presented mode that changes the size of the stage is a HIDDEN swap (beginStageSwap): the
         * stage goes to almost 0 opacity → the page renders the new view → the stage takes its new geometry → C#
         * asks the page to report when it has PAINTED at that size (callAwaitPaint → ixian:callPainted:<token>) →
         * the stage fades in. A timeout shows it in any case. With no swap the old view shows in the new geometry
         * for some frames. 0.01 and not 0: Android does not draw a view at alpha 0, so its WebView would make no
         * frame, and no painted signal, until it is visible again. */
        private const double swapHiddenOpacity = 0.01;
        private const int swapRevealTimeoutMs = 600;
        private const uint swapFadeMs = 120;
        private static long swapToken = 0;            // the swap the next callPainted must match; bumped when consumed
        private static readonly System.Diagnostics.Stopwatch swapClock = System.Diagnostics.Stopwatch.StartNew();
        private static long swapStartedMs = 0;        // for the [CALLSWAP] log line: hidden → revealed, and by what (painted or timeout)
        /* A probe: between the paint request and the reveal, [CALLSWAP] also logs WHEN the native layout ran, when
         * the stage got its new height and when the call WebView did, so that the log shows where the time goes:
         * the MAUI layout, the resize of the WebView or the paint of the page. Integers only: no address, no name. */
        private static bool swapProbeArmed = false;
        private static readonly object speakerChainLock = new object();
        private static Task speakerChain = Task.CompletedTask;   // the speaker route switches, one after the other, off the UI thread
        public static readonly Color callGround = Color.FromArgb("#14161c");   // = surfaceColorStringFor("call.html")
        /* On the Mac the stage is TRANSPARENT and call.html paints everything itself: the dark scrim of the ring
         * OVER the app, and the minimised card with its own corners and shadow. On Windows this is the start
         * value only: the scrim of ring and full is native there, and only the card is a WebView (see
         * winScrim). The phone keeps the opaque dark stage (no white flash at a ring). The frame before the
         * first paint is not seen: the stage is revealed only when the page is ready (Opacity 0 until then). */
#if WINDOWS || MACCATALYST
        public static readonly Color stageGround = Colors.Transparent;
#else
        public static readonly Color stageGround = callGround;
#endif
#if MACCATALYST
        private const double cardShadowPadDip = 8;    // = --call-card-pad of call.html on desktop: room for the card's own shadow
#else
        private const double cardShadowPadDip = 0;    // phone: the native Border clips and gives the shadow · Windows: the stage IS the card (see below)
#endif
#if WINDOWS
        /* Windows: the WebView2 of WinUI 3 has no transparent background (alpha 0 is drawn as the theme page brush),
         * so the WebView is only as big as the CARD and everything around it is native. ring / full: the stage fills
         * the window with the native scrim (the app shows through) and the WebView sits in the centre at the card
         * size; call.html reports the card height (ixian:callCardH:<dip>), the width is fixed here. bar: the stage
         * is exactly the card. The opaque ground of the WebView2 (webViewDefaultGround) shows only in the round
         * corners of the card, so it is the colour behind them. The Mac keeps the see-through page. */
        private static readonly Color winScrim = Color.FromRgba(17, 18, 19, 153);   // = tokens.css --surface-scrim rgba(17, 18, 19, 0.6)
        private const double winScrimAlpha = 0.6;
        private const double winCardWidthDip = 400;      // = call-overlay.css / call-screen.css desktop card width
        private const double winCardEstimateDip = 480;   // before the first ixian:callCardH (the stage is hidden then)
        private static double winCardH = 0;              // the card height call.html reported (dip = CSS px)
        /* Below this window height the ring card is the COMPACT one (data-call-compact of call.html: identity
         * left, actions right, about 130 px): a tall card in a short window would scroll. */
        private const double winCompactBelowDip = 520;
        private string winCompactSent = "";              // per page: the last setCallCompact pushed to THIS shell
#endif
        private static bool expanded = false;         // "full" vs "bar" for the live call
        private static string expandedSession = "";   // the call the expanded flag was chosen for
#if WINDOWS || MACCATALYST
        private const bool expandByDefault = false;   // desktop: the card; the app stays in reach
#else
        private const bool expandByDefault = true;    // phone: the full call screen first, like the dialers
#endif
        private static Grid? callHostGrid = null;
        private static bool modalFallback = false;      // presented via PushModalAsync (legacy page on top)
        private static bool presented = false;          // stage revealed (shell ready or timeout)
        private static string surfaceMode = "";         // "ring" | "full" | "bar"

        // last pushed state — kept so ixian:onload (and any re-present) can re-push
        private string stateKind = "";                  // "ring" | "dialing" | "incall"
        private string stateName = "";
        private string stateAvatar = "";
        private string stateText = "";
        private long stateStarted = 0;
        private string stateSession = "";
        private string stateAddress = "";
        private bool shellReady = false;

        public CallPage()
        {
            InitializeComponent();
            NavigationPage.SetHasNavigationBar(this, false);
            loadPage(webView, "call.html");
#if MACCATALYST
            /* A WKWebView is OPAQUE by default, and a clear MAUI background does not reach it. The desktop call
             * surface needs a see-through page (the scrim over the app, the round card), so that is set on the
             * platform view as soon as it exists. */
            webView.HandlerChanged += (s, e) =>
            {
                try
                {
                    if (webView.Handler?.PlatformView is WebKit.WKWebView wk)
                    {
                        wk.Opaque = false;
                        wk.BackgroundColor = UIKit.UIColor.Clear;
                        wk.ScrollView.BackgroundColor = UIKit.UIColor.Clear;
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("CallPage: transparent WKWebView not applied: " + ex.GetType().Name);
                }
            };
#endif
        }

        public override void recalculateLayout()
        {
            ForceLayout();
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            // Cancel first. A throw in a branch must not leave an ixian: navigation for the WebView to load.
            e.Cancel = true;

            // appAccept / appReject / hangUp: the global call verbs (VoIPManager handles them; the
            // acceptsCallPushes gates hold).
            if (onNavigatingGlobal(current_url))
            {
                e.Cancel = true;
                return;
            }

            if (current_url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            else if (current_url.StartsWith("ixian:call", StringComparison.Ordinal))
            {
                onCallControl(current_url);
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;
        }

        /* The call verbs, handled HERE and not in onNavigatingGlobal: only the call page can send them, so no other
         * page (a mini app too) can mute, route, silence or decline a call. The message text is never logged.
         *   ixian:callExpand · callMinimise · callPainted:<token> · callCardH:<dip>     presentation only
         *   ixian:callMute:<0|1>:<sid> · callSpeaker:<0|1>:<sid> · callSilence:<sid>    mute · route · the LOCAL ring
         *   ixian:callDeclineMsg:<sid>:<base64url UTF-8>                               reject, and one chat message
         * Each argument is tested: <sid> hex, the flag "0" or "1", a number digits only, the text base64url. */
        private void onCallControl(string url)
        {
            try
            {
                if (url.Equals("ixian:callExpand", StringComparison.Ordinal))
                {
                    setExpanded(true);
                    return;
                }
                if (url.Equals("ixian:callMinimise", StringComparison.Ordinal))
                {
                    setExpanded(false);
                    return;
                }
                string[] parts = url.Split(':');
                string verb = parts.Length > 1 ? parts[1] : "";
                /* Presentation signals of the page (no call state; they change the stage only). Digits only;
                 * anything else is dropped. */
                if (verb == "callPainted" && parts.Length == 3)
                {
                    if (parts[2].Length <= 18 && long.TryParse(parts[2], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out long token))
                    {
                        showStage(token, true);
                    }
                    return;
                }
                if (verb == "callCardH" && parts.Length == 3)
                {
#if WINDOWS
                    if (parts[2].Length <= 4 && int.TryParse(parts[2], System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out int h)
                        && h >= 120 && h <= 1600)
                    {
                        bool changed;
                        lock (callLock)
                        {
                            changed = Math.Abs(winCardH - h) >= 1;
                            winCardH = h;
                        }
                        if (changed)
                        {
                            applyStageLayout();
                        }
                    }
#endif
                    return;
                }
                if ((verb == "callMute" || verb == "callSpeaker") && parts.Length == 4)
                {
                    byte[]? sid = parseSession(parts[3]);
                    if (sid == null || (parts[2] != "0" && parts[2] != "1"))
                    {
                        return;
                    }
                    if (verb == "callMute")
                    {
                        VoIPManager.setMuted(sid, parts[2] == "1");
                    }
                    else if (SPlatformUtils.callSpeakerRoute)
                    {
                        /* The route switch is a BLOCKING platform call, so it does not run here, in the navigation
                         * callback on the UI thread: the page could not paint its button until it returned. It
                         * runs off the UI thread, on ONE serial chain, so that two quick taps are applied in
                         * their order. The echo of C# still overwrites what the page showed at the tap. */
                        bool wantSpeaker = parts[2] == "1";
                        lock (speakerChainLock)
                        {
                            speakerChain = speakerChain.ContinueWith(_ =>
                            {
                                try { VoIPManager.setSpeaker(sid, wantSpeaker); }
                                catch (Exception ex) { Logging.warn("Call: speaker switch failed: " + ex.GetType().Name); }
                            }, TaskScheduler.Default);
                        }
                    }
                    return;
                }
                if (verb == "callSilence" && parts.Length == 3 && SPlatformUtils.callRings)
                {
                    byte[]? sid = parseSession(parts[2]);
                    if (sid != null)
                    {
                        VoIPManager.silenceRinging(sid);
                    }
                    return;
                }
                if (verb == "callDeclineMsg" && parts.Length == 4)
                {
                    byte[]? sid = parseSession(parts[2]);
                    string? text = decodeCopyPayload(parts[3]);
                    // the length is tested AFTER the trim, in rejectCallWithMessage
                    if (sid == null || string.IsNullOrEmpty(text))
                    {
                        return;
                    }
                    if (!VoIPManager.rejectCallWithMessage(sid, text))
                    {
                        Logging.warn("Call: decline with a message refused (no unanswered incoming ring on that session).");
                    }
                    return;
                }
            }
            catch (Exception e)
            {
                Logging.warn("Call control failed: " + e.GetType().Name);
            }
        }

        /** Hex session id → bytes, or null. Anything that is not 2..128 hex chars is refused. */
        private static byte[]? parseSession(string hex)
        {
            if (string.IsNullOrEmpty(hex) || hex.Length > 128 || hex.Length % 2 != 0)
            {
                return null;
            }
            foreach (char c in hex)
            {
                bool ok = (c >= '0' && c <= '9') || (c >= 'a' && c <= 'f') || (c >= 'A' && c <= 'F');
                if (!ok)
                {
                    return null;
                }
            }
            return Crypto.stringToHash(hex);
        }

        /** Card ⇄ full call screen. Presentation only; a ring is never affected. */
        private static void setExpanded(bool on)
        {
            bool apply;
            CallPage? page;
            lock (callLock)
            {
                if (current == null || surfaceMode == "ring")
                {
                    return;
                }
                expanded = on;
                apply = surfaceMode != (on ? "full" : "bar");
                page = current;
            }
            if (apply)
            {
                /* The page changes FIRST: the mode is recorded and the cached state of this page is pushed on
                 * the UI thread (no file read), and the geometry of the stage follows inside the hidden swap.
                 * In the other order the OLD view shows in the NEW geometry for some frames. The broadcast
                 * below still runs and pushes the same state again. */
                string mode = on ? "full" : "bar";
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    string from;
                    lock (callLock)
                    {
                        if (current != page || surfaceMode == "ring")
                        {
                            return;   // the call ended or a ring replaced it meanwhile
                        }
                        from = surfaceMode;   // the REAL mode of before: a broadcast can have set it already
                        surfaceMode = mode;
                    }
                    beginStageSwap(page, true, from);   // hidden → new view → new geometry → painted → fade in
                });
            }
            // showBar reads the avatar file before it dispatches: never on the UI thread
            System.Threading.Tasks.Task.Run(() => SpixiContentPage.broadcastCallState());
        }

        /** Hardware back while the RING is up → `callBack` of the page (it closes the decline-with-message
         *  sheet if one is open; a ring with no sheet stays). */
        public static void forwardBackToShell()
        {
            CallPage? page;
            lock (callLock)
            {
                page = current;
            }
            if (page != null && page.shellReady)
            {
                Utils.sendUiCommand(page, "callBack");
            }
        }

        /** Hardware back on the expanded call screen = minimise (the Android dialer rule).
         *  Returns true when it consumed the press. */
        public static bool minimiseOnBack()
        {
            lock (callLock)
            {
                if (current == null || surfaceMode != "full")
                {
                    return false;
                }
            }
            setExpanded(false);
            return true;
        }

        private void onLoad()
        {
#if IOS
            // The in-place stage never gets OnAppearing, so the iOS keyboard observer is attached here
            // (call.html is in KEYBOARD_INSET_SHELLS): the field of "decline with a message" must not be
            // under the keyboard.
            attachKeyboardInsetObserver();
#endif
            shellReady = true;
#if WINDOWS
            winCompactSent = "";   // a new page document has no compact flag: the next layout sends it again
#endif
            pushState();           // deliver the pending state before the reveal
            revealSurface(this);   // shell signaled ready → show (beats the timeout)
        }

        private void setState(string kind, string nick, string avatar, string text, long started, string session, string address)
        {
            stateKind = kind;
            stateName = nick ?? "";
            stateAvatar = avatar ?? "";
            stateText = text ?? "";
            stateStarted = started;
            stateSession = session ?? "";
            stateAddress = address ?? "";
            pushState();
        }

        private void pushState()
        {
            if (!shellReady || stateKind == "")
            {
                return;
            }
            /* What this platform can do (no dead buttons) and the live control state, read from VoIPManager
             * each time: the buttons show what C# did. Pushed BEFORE setCallUi: setCallUi is the push that
             * makes the views, so the caps and the control state for the new kind must be there already (a
             * push from ring to in-call must not show the card for a frame on its way to the expanded screen). */
            Utils.sendUiCommand(this, "setCallCaps",
                "1",                                            // mute: all four platforms (zeroed PCM)
                SPlatformUtils.callSpeakerRoute ? "1" : "0",    // speaker route
                SPlatformUtils.callRings && SNotificationPrefs.callRingtone ? "1" : "0",   // silence the local ring; no "Silence" when the ringtone is off (nothing rings)
                "1");                                           // decline with a message
            bool isExpanded;
            lock (callLock)
            {
                isExpanded = surfaceMode == "full";
            }
            Utils.sendUiCommand(this, "setCallAudio",
                VoIPManager.currentCallMuted ? "1" : "0",
                VoIPManager.currentCallSpeaker ? "1" : "0",
                VoIPManager.currentCallRingSilenced ? "1" : "0",
                isExpanded ? "1" : "0",
                VoIPManager.currentCallRingGen.ToString(System.Globalization.CultureInfo.InvariantCulture));
            Utils.sendUiCommand(this, "setCallUi", stateKind, stateName, stateAvatar, stateText, stateStarted.ToString(), stateSession, stateAddress);
        }

        /* ————— static presenter —————————————————————————————————————————————— */

        /** True while the RING is up — HomePage swallows hardware back then
         *  (Accept/Decline/timeout are the only exits, like the lock). */
        public static bool isRingPresented()
        {
            lock (callLock)
            {
                return current != null && surfaceMode == "ring";
            }
        }

        /** Incoming call → full-window ring. Identity comes from the Friend —
         *  always right, no shell roster involved. Idempotent per state. */
        public static void showRing(Friend friend, byte[] session_id)
        {
            if (friend == null || session_id == null)
            {
                return;
            }
            string nick = friend.nickname;
            string address = friend.walletAddress.ToString();
            string session = Crypto.hashToString(session_id);
            // imageToDataUri reads a file. Do it HERE, on the thread of the caller, and not inside the lambda:
            // the read of an avatar that is not cached must not block the UI thread when the ring has to paint.
            string avatar = Utils.imageToDataUri(IxianHandler.localStorage.getAvatarPath(address));
            MainThread.BeginInvokeOnMainThread(() =>
            {
                CallPage? page = ensureSurface(true);
                if (page == null)
                {
                    return;
                }
                setMode("ring");
                page.setState("ring", nick, avatar, SpixiLocalization._SL("global-call-incoming"), 0, session, address);
            });
        }

        /** Dialing or in a call → the card or the expanded view. `text` is the line that C# localized;
         *  started == 0 means dialing (no timer). */
        public static void showBar(byte[] session_id, string text, long call_started_time)
        {
            if (session_id == null)
            {
                return;
            }
            string session = Crypto.hashToString(session_id);
            // Take the contact and its avatar ONE time, before the dispatch: the identity cannot then go with
            // the text of another call. The caller can be the main thread (the Accept verb, a call started
            // from a page, the modal hand-off of hideSurface); imageToDataUri caches by path.
            Friend? f = VoIPManager.currentCallContact;
            string nick = f != null ? f.nickname : "";
            string address = f != null ? f.walletAddress.ToString() : "";
            string avatar = f != null ? Utils.imageToDataUri(IxianHandler.localStorage.getAvatarPath(address)) : "";
            MainThread.BeginInvokeOnMainThread(() =>
            {
                // An answered ring that was presented with the MODAL fallback cannot become a card (the
                // modal covers the window): hand off and return. hideSurface clears its state at once and,
                // when the modal has really popped, asserts the current call state again; that comes back
                // here with wasModal == false and stages the card in place. The view work of hideSurface
                // is DISPATCHED: in this same turn the dying modal is still on the ModalStack, so
                // ensureSurface would find the host covered and stage no card.
                bool wasModal;
                lock (callLock)
                {
                    wasModal = current != null && modalFallback;
                }
                if (wasModal)
                {
                    hideSurface();
                    return;
                }
                CallPage? page = ensureSurface(false);
                if (page == null)
                {
                    // A pushed page covers the host: no card there (see ensureSurface). The call itself
                    // goes on.
                    return;
                }
                bool full;
                lock (callLock)
                {
                    if (expandedSession != session)
                    {
                        // A NEW call picks the platform default once; later pushes keep the user's choice.
                        expandedSession = session;
                        expanded = expandByDefault;
                    }
                    full = expanded;
                }
                setMode(full ? "full" : "bar");
                page.setState(call_started_time > 0 ? "incall" : "dialing", nick, avatar, text ?? "", call_started_time, session, address);
            });
        }

        /** Call over (any path: accept-elsewhere teardown, decline, remote hang-up, ring timeout, error)
         *  → dismiss and dispose. */
        public static void hideSurface()
        {
            // Clear the STATE at once (callLock guards it, and it touches no view): a caller that hides and
            // presents again in the same turn, or a new call from a network thread while the teardown is
            // still queued, can then never take the dying page. Only the VIEW work is dispatched.
            CallPage? page;
            Border? stage;
            Grid? grid;
            bool wasModal;
            lock (callLock)
            {
                // `expanded` and `expandedSession` are NOT reset here: every lock hides the surface, and the
                // user's minimise must hold after the unlock. A NEW call takes the default again, because
                // its session id is another one (showBar).
                page = current;
                stage = callStage;
                grid = callHostGrid;
                wasModal = modalFallback;
                current = null;
                callStage = null;
                callHostGrid = null;
                modalFallback = false;
                presented = false;
                surfaceMode = "";
            }
            if (page == null)
            {
                return;
            }
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    if (wasModal)
                    {
                        INavigation? rootNav = (Application.Current?.MainPage as NavigationPage)?.Navigation;
                        if (rootNav != null && rootNav.ModalStack.Contains(page))
                        {
                            // PopModalAsync pops the TOP of the modal stack, NOT this page. If another modal
                            // is on top (only a LOCK can be), a pop would dismiss the lock. lockUp() and
                            // App.OnResume keep that from happening; this test is the fail-closed guard:
                            // never pop a modal that is not ours.
                            if (rootNav.ModalStack.LastOrDefault() == page)
                            {
                                await rootNav.PopModalAsync(false);
                            }
                            else
                            {
                                Logging.error("Call surface: another modal is on top — refusing to pop it. (Unreachable by construction: lockUp() + App.OnResume keep the call surface and any lock mutually exclusive.)");
                                page.Dispose(true);   // still on the ModalStack: force the teardown, so that no live ring of an ended call waits under the top modal
                                return;
                            }
                        }
                        page.Dispose();
                        // The modal is really gone now: assert the CURRENT call state again. A call that is
                        // still live (an answered ring that becomes a card) gets its in-place surface; a call
                        // that ended comes into hideSurface again and does nothing (current == null). The
                        // hand-off of showBar for wasModal relies on this.
                        SpixiContentPage.broadcastCallState();
                        return;
                    }
                    if (grid != null)
                    {
                        grid.SizeChanged -= onHostGridSizeChanged;
                    }
                    if (stage != null)
                    {
                        // Hide first (a property change), let the frame commit, then detach and dispose
                        // the WebView.
                        Microsoft.Maui.Controls.ViewExtensions.CancelAnimations(stage);   // a reveal fade must not bring a dying stage back
                        stage.Opacity = 0;
                        setStageInput(stage, false);
                    }
                    Task.Delay(100).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try
                        {
                            if (grid != null && stage != null)
                            {
                                grid.Children.Remove(stage);
                                if (stage.Content is ContentView innerView)
                                {
                                    innerView.Content = null;
                                }
                                stage.Content = null;
                            }
                            page.Dispose();
                        }
                        catch (Exception ex)
                        {
                            Logging.error("Call surface teardown failed: " + ex);
                        }
                    }));
                }
                catch (Exception ex)
                {
                    Logging.error("Call surface hide failed: " + ex);
                }
            });
        }

        /** True while the app is LOCKED, in any of the three forms of a lock: in place (modalOverlayOp), pushed as
         *  a modal (the fallback of pushModalLoaded, presentPlainModal, the PushModalAsync of App.OnResume), or the
         *  boot lock (the root page when the app lock is on). A call surface must NEVER be presented over any of
         *  them: the modal fallback is above the whole page tree, so a ring would cover the lock, and the pop of
         *  hideSurface could then take the LOCK away. The in-place stage is below a lock by its ZIndex. */
        private static bool lockUp(INavigation? rootNav)
        {
            // isLockStaging: a lock that LOADS and is not presented yet is not seen by the three tests
            // below, for more than a second (App.OnResume, the confirm of SettingsPage). A ring admitted
            // then would take the modal fallback and end UNDER the lock, where hideSurface cannot pop it.
            if (hasModalOverlay() || isLockStaging())
            {
                return true;
            }
            if (rootNav == null)
            {
                return false;
            }
            try
            {
                return rootNav.ModalStack.Any(p => p is LockPage)
                    || rootNav.NavigationStack.LastOrDefault() is LockPage;
            }
            catch (Exception ex)
            {
                Logging.warn("lockUp: " + ex);
                return true;   // fail CLOSED — a lock we cannot rule out wins
            }
        }

        // Main thread only. allowModalFallback: the RING must present also when a pushed page covers
        // the host (a modal push); the card must not.
        private static CallPage? ensureSurface(bool allowModalFallback)
        {
            lock (callLock)
            {
                if (current != null)
                {
                    return current;
                }
            }
            SpixiContentPage? host = getOverlayHost();
            Grid? grid = host?.Content as Grid;
            INavigation? rootNav = (Application.Current?.MainPage as NavigationPage)?.Navigation;

            // Never present ANY call surface while the app is locked (see lockUp). Fail closed, and set
            // the one-shot refresh flag, so that the first UI tick after the unlock presents the ring or
            // the card. The call itself goes on.
            if (lockUp(rootNav))
            {
                /* A diagnostic line, so that this refusal is not silent: the callee would ring with no call
                 * surface and no reason in the log. lockUp() is also true for a lock that only loads, and
                 * its test is NOT App.isAppLockActive (the flag of the ring gate), so the two can disagree.
                 * Both values false in the line = the test of the root ModalStack / NavigationStack matched. */
                Logging.info("Call surface: REFUSED, a lock is up or staging — modalOverlay={0} lockStaging={1} (#894)",
                    hasModalOverlay(), isLockStaging());
                UIHelpers.refreshAppRequests = true;
                return null;
            }

            bool hostOnTop = host != null && rootNav != null
                && rootNav.NavigationStack.LastOrDefault() == host
                && rootNav.ModalStack.Count == 0
                && !hasModalOverlay();   // never stage anything over an in-place lock

            if (grid != null && hostOnTop)
            {
                CallPage page = new CallPage();
                View? content = page.Content;
                if (content == null)
                {
                    /* Not silent either: the call would run with no surface and no reason in the log.
                     * Possible only if the XAML gives no Content. */
                    Logging.error("Call surface: REFUSED, the page has no Content — the XAML did not materialise (#894)");
                    return null;
                }
                /* A Border has no CascadeInputTransparent (it is a View, not a Layout), so the input gate is on
                 * an INNER ContentView, which has it. Every change goes through setStageInput, which sets
                 * BOTH, so that a hidden or fading stage never takes a tap on any platform. */
                ContentView inner = new ContentView
                {
                    InputTransparent = true,
                    CascadeInputTransparent = true,
                    Padding = new Thickness(0),
                    Shadow = permanentContainerShadow(),   // see cardShadowFor
                };
                Border stage = new Border
                {
                    Opacity = 0,                 // revealed on shell-ready (or the timeout)
                    InputTransparent = true,
                    BackgroundColor = stageGround,   // the dark call ground on a phone; transparent on desktop (see stageGround)
                    StrokeThickness = 0,
                    Stroke = Colors.Transparent,
                    Padding = new Thickness(0),
                    StrokeShape = new Microsoft.Maui.Controls.Shapes.RoundRectangle { CornerRadius = new CornerRadius(0) },
                    ZIndex = Z_CALL_SURFACE,
                    Shadow = cardShadowFor("ring"),   // Android: a shadow that is NOT null from the start (see cardShadowFor)
                };
                try
                {
                    page.Content = null;
                    inner.Content = content;
                    stage.Content = inner;
                    if (grid.ColumnDefinitions.Count > 1)
                    {
                        Grid.SetColumnSpan(stage, grid.ColumnDefinitions.Count);
                    }
                    if (grid.RowDefinitions.Count > 1)
                    {
                        Grid.SetRowSpan(stage, grid.RowDefinitions.Count);
                    }
                    grid.Children.Add(stage);    // WebView gets a handler → boots
#if ANDROID
                    stage.Handler?.UpdateValue(nameof(IView.Opacity));   // at connect MAUI puts the first Opacity = 0 on the native view inside the wrapper only: put it on the permanent wrapper too
#endif
                    grid.SizeChanged += onHostGridSizeChanged;
                    stage.SizeChanged += onStageSizeChanged;            // for the [CALLSWAP] probe
#if WINDOWS
                    /* On Windows the dim around the ring card is the NATIVE scrim (the WebView2 has the size of the card),
                     * so the page does not see a tap there. A tap on the scrim OUTSIDE the card sends the same `callBack`
                     * as hardware back: it closes an open decline sheet and does nothing to a ring with none. Ring only;
                     * a tap inside the bounds of the card is ignored here (the WebView has it). */
                    TapGestureRecognizer scrimTap = new TapGestureRecognizer();
                    scrimTap.Tapped += onWinScrimTapped;
                    stage.GestureRecognizers.Add(scrimTap);
#endif
                    page.webView.SizeChanged += onCallWebViewSizeChanged;   // for the [CALLSWAP] probe
                }
                catch (Exception ex)
                {
                    Logging.error("Call surface staging failed: " + ex);
                    try { page.Content = content; } catch { }
                    try { page.Dispose(); } catch { }
                    return null;
                }
                lock (callLock)
                {
                    current = page;
                    callStage = stage;
                    callHostGrid = grid;
                    modalFallback = false;
                    presented = false;
                }
                // Reveal at "ready" or at the timeout (call.html is small: 1500 ms). The timer is for THIS page
                // only: the timer of a call before must not reveal the stage of the NEXT call before its page
                // has loaded (an opaque cover with no Accept / Decline).
                CallPage owner = page;
                Task.Delay(1500).ContinueWith(_ => revealSurface(owner));
                return page;
            }

            if (!allowModalFallback || rootNav == null)
            {
                // A pushed page (a money flow, the scan, a mini app) covers the host: the card is not
                // presented there, on purpose. Set the refresh flag, as the lockUp branch does, so that
                // the card comes as soon as that page goes.
                Logging.warn("Call surface: host covered/unavailable — bar not presented.");
                UIHelpers.refreshAppRequests = true;
                return null;
            }

            // A pushed page covers the host, or the app still starts: a real modal push (as the lock does).
            // The ModalStack is above the page tree, so the RING is never out of view.
            CallPage modalPage = new CallPage();
            lock (callLock)
            {
                current = modalPage;
                callStage = null;
                callHostGrid = null;
                modalFallback = true;
                presented = true;
            }
            try
            {
                _ = rootNav.PushModalAsync(modalPage, Config.defaultXamarinAnimations);
            }
            catch (Exception ex)
            {
                Logging.error("Call surface modal fallback failed: " + ex);
                lock (callLock)
                {
                    current = null;
                    modalFallback = false;
                    presented = false;
                    surfaceMode = "";
                }
                try { modalPage.Dispose(); } catch { }
                return null;
            }
            return modalPage;
        }

        private static void setMode(string mode)
        {
            bool changed;
            string from;
            CallPage? page;
            lock (callLock)
            {
                from = surfaceMode;
                changed = surfaceMode != mode;
                surfaceMode = mode;
                page = current;
            }
            if (changed)
            {
                beginStageSwap(page, false, from);   // the caller pushes the state right after (setState)
            }
        }

        /* Only a swap that CHANGES the size of the stage is hidden. ring ⇄ full on a phone or the Mac is the whole
         * window both ways: a hidden swap would show the app under an answered call for a moment. On Windows each
         * mode has its own card size, so every change hides. */
        private static bool swapResizes(string from, string to)
        {
            if (from == to)
            {
                return false;
            }
#if WINDOWS
            return true;
#else
            return from == "bar" || to == "bar";
#endif
        }

        /* The HIDDEN swap. Main thread. A stage that is not presented yet takes only its geometry (revealSurface
         * waits for the paint itself). A presented one goes to almost 0 opacity, takes the new view (pushState,
         * when the caller does not push right after) and the new geometry, and comes back at the "painted"
         * signal of the page for this token, or at the timeout. */
        private static void beginStageSwap(CallPage? page, bool pushState, string fromMode)
        {
            Border? stage;
            bool shown;
            string mode;
            long token;
            lock (callLock)
            {
                stage = callStage;
                shown = presented;
                mode = surfaceMode;
                token = ++swapToken;   // also retires a swap still waiting for its paint
            }
            if (stage == null || page == null || !shown)
            {
                if (pushState && page != null)
                {
                    try { page.pushState(); } catch (Exception ex) { Logging.warn("CallPage: state push failed: " + ex.GetType().Name); }
                }
                applyStageLayout();
                return;
            }
            if (!swapResizes(fromMode, mode))
            {
                // a same-size swap (ring ⇄ full off Windows): in place, never hidden
                if (pushState)
                {
                    try { page.pushState(); } catch (Exception ex) { Logging.warn("CallPage: state push failed: " + ex.GetType().Name); }
                }
                applyStageLayout();
                if (stage.Opacity < 1)
                {
                    /* It replaced a resizing swap that is still hidden (or fading in): that stage has not painted its
                     * new size yet. Reveal at the paint of THIS token, never at once. */
                    requestPaint(page, token, mode);
                }
                return;
            }
            Microsoft.Maui.Controls.ViewExtensions.CancelAnimations(stage);
            stage.Opacity = swapHiddenOpacity;
            setStageInput(stage, false);
            if (pushState)
            {
                try { page.pushState(); } catch (Exception ex) { Logging.warn("CallPage: state push failed: " + ex.GetType().Name); }
            }
            applyStageLayout();
            requestPaint(page, token, mode);
        }

        /** Ask the shell to say when it has painted `mode` at the stage's new size; reveal on the answer or
         *  the timeout. Posted, so it runs AFTER the state pushes and the layout queued in this turn. */
        private static void requestPaint(CallPage page, long token, string mode)
        {
            lock (callLock)
            {
                swapStartedMs = swapClock.ElapsedMilliseconds;   // for the [CALLSWAP] log line
                swapProbeArmed = true;                            // arms the [CALLSWAP] probe
            }
            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (page.shellReady)
                {
                    /* Windows: the largest height that a card can have in this window (applyStageLayout clamps to it).
                     * The page waits for EXACTLY min(its card height, this), never for the first resize, which can
                     * still be the card of the mode before. 0 = no clamp (every other platform). */
                    string maxH = "0";
#if WINDOWS
                    Grid? g;
                    lock (callLock)
                    {
                        g = callHostGrid;
                    }
                    // before the first arrange applyStageLayout clamps to its own fallback: send the same one
                    double gh = g != null && g.Height > 0 ? g.Height : winCardEstimateDip + 48;
                    maxH = ((int)Math.Floor(gh - 16)).ToString(System.Globalization.CultureInfo.InvariantCulture);
#endif
                    Utils.sendUiCommand(page, "callAwaitPaint", token.ToString(System.Globalization.CultureInfo.InvariantCulture), mode, maxH);
                }
            });
            Task.Delay(swapRevealTimeoutMs).ContinueWith(_ => showStage(token));
        }

        /* The shadow of the stage. On Android, MAUI gives a view with a Shadow, a Clip or InputTransparent = true a
         * WrapperView CONTAINER. Adding or removing it gives the native view a new parent, and a container made in
         * the middle of a swap does not get the alpha of the view (a bare shadow would show over a hidden card).
         * So on Android the stage and its inner view have a shadow that is NOT null from the start: the container
         * is permanent, every later Opacity goes to the wrapper, and the shadow hides WITH the card. Its opacity
         * is 0 outside the minimised card. iPhone: a shadow on the card only. Desktop: none (the card draws its own). */
        private static Microsoft.Maui.Controls.Shadow? cardShadowFor(string mode)
        {
#if ANDROID
            // outside the card the shadow is the zero-size form: nothing to compute again at each layout
            return mode == "bar"
                ? new Microsoft.Maui.Controls.Shadow { Brush = Brush.Black, Opacity = 0.28f, Radius = 20, Offset = new Point(0, 6) }
                : new Microsoft.Maui.Controls.Shadow { Brush = Brush.Black, Opacity = 0f, Radius = 0, Offset = new Point(0, 0) };
#elif IOS
            // the card shadow on the bar, none on ring / full
            return mode == "bar" ? new Microsoft.Maui.Controls.Shadow { Brush = Brush.Black, Opacity = 0.28f, Radius = 20, Offset = new Point(0, 6) } : null;
#else
            return null;
#endif
        }

        /** Android only: a shadow that draws NOTHING. It is there so that the inner input gate has a permanent MAUI
         *  container, and a change of its InputTransparent never gives the WebView inside a new parent (a detach
         *  and an attach). Do not remove it as dead weight. */
        private static Microsoft.Maui.Controls.Shadow? permanentContainerShadow()
        {
#if ANDROID
            return new Microsoft.Maui.Controls.Shadow { Brush = Brush.Black, Opacity = 0f, Radius = 0, Offset = new Point(0, 0) };
#else
            return null;
#endif
        }

        /** The painted signal (or the timeout) for `token`: fade the stage in. A stale token is a no-op. */
        private static void showStage(long token, bool painted = false)
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                Border? stage;
                string mode;
                long waited;
                lock (callLock)
                {
                    if (token != swapToken || !presented || callStage == null)
                    {
                        return;
                    }
                    swapToken++;   // consumed: the late timeout (or a second signal) for this swap does nothing
                    stage = callStage;
                    mode = surfaceMode;
                    waited = swapClock.ElapsedMilliseconds - swapStartedMs;
                    swapProbeArmed = false;
                }
                bool snap = revealSnaps(mode);
                Logging.info("[CALLSWAP] reveal mode={0} via={1} t={2}ms fade={3}", mode, painted ? "painted" : "timeout", waited, snap ? 0 : (int)swapFadeMs);
                setStageInput(stage, true);
                Microsoft.Maui.Controls.ViewExtensions.CancelAnimations(stage);
                if (snap)
                {
                    stage.Opacity = 1;
                }
                else
                {
                    _ = Microsoft.Maui.Controls.ViewExtensions.FadeTo(stage, 1, swapFadeMs, Easing.CubicOut);
                }
            });
        }

        /* On a PHONE the minimised card does not fade in natively: the page fades the card itself (callbar.css
         * .c-callbar → [data-open]), and a C# fade would only add its 120 ms. Under the card is only the card; the
         * app around it is visible already. Ring and full keep the fade, and so does desktop. */
        private static bool revealSnaps(string mode)
        {
#if ANDROID || IOS
            return mode == "bar";
#else
            return false;
#endif
        }

        /** One [CALLSWAP] stamp while a swap waits for its paint. Integers only. */
        private static void probeSwap(string what, double value)
        {
            long t;
            lock (callLock)
            {
                if (!swapProbeArmed)
                {
                    return;
                }
                t = swapClock.ElapsedMilliseconds - swapStartedMs;
            }
            Logging.info("[CALLSWAP] {0}={1} t={2}ms", what, (int)Math.Round(value), t);
        }

#if WINDOWS
        private static void onWinScrimTapped(object? sender, TappedEventArgs e)
        {
            Border? stage;
            string mode;
            lock (callLock)
            {
                stage = callStage;
                mode = surfaceMode;
            }
            if (stage == null || mode != "ring" || stage.Opacity < 1 || stage.Content is not ContentView inner)
            {
                return;
            }
            Microsoft.Maui.Graphics.Point? at = e.GetPosition(stage);
            if (at == null || inner.Bounds.Contains(at.Value))
            {
                return;   // inside the card: the WebView's own tap, never a dim tap
            }
            forwardBackToShell();
        }

#endif
        private static void onStageSizeChanged(object? sender, EventArgs e)
        {
            if (sender is VisualElement v)
            {
                probeSwap("stageH", v.Height);
            }
        }

        private static void onCallWebViewSizeChanged(object? sender, EventArgs e)
        {
            if (sender is VisualElement v)
            {
                probeSwap("webviewH", v.Height);
            }
        }

        private static void revealSurface(CallPage? owner = null)
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                Border? stage;
                lock (callLock)
                {
                    if (current == null || presented)
                    {
                        return;
                    }
                    if (owner != null && owner != current)
                    {
                        return;   // the timer of a call before: not ours to reveal
                    }
                    presented = true;
                    stage = callStage;
                }
                if (stage == null)
                {
                    return;
                }
                applyStageLayout();
                CallPage? page = owner;
                if (page != null && page.shellReady)
                {
                    /* The page is up: reveal at its "painted" signal at the size of the stage, as a swap does (on
                     * Windows the page reports the card height first). */
                    long token;
                    string mode;
                    lock (callLock)
                    {
                        token = ++swapToken;
                        mode = surfaceMode;
                    }
                    stage.Opacity = swapHiddenOpacity;
                    requestPaint(page, token, mode);
                    return;
                }
                setStageInput(stage, true);   // the 1.5 s timeout with no shell: show what there is
                stage.Opacity = 1;
            });
        }

        /** The ONE input toggle of the stage: the Border AND the inner cascading ContentView together (see
         *  ensureSurface). */
        private static void setStageInput(Border stage, bool accepts)
        {
            stage.InputTransparent = !accepts;
            if (stage.Content is ContentView innerView)
            {
                innerView.InputTransparent = !accepts;
            }
        }

        private static void onHostGridSizeChanged(object? sender, EventArgs e)
        {
            applyStageLayout();   // place the stage again after a resize of the window or of a pane
        }

        /* The top and side insets are pushed live, and the minimised card is PLACED from them (below TopInsetDip,
         * beside the side insets): place the stage again when they change, so that a rotation cannot leave the
         * card under the status bar or a side navigation bar. */
        public static void relayoutStageForInsets()
        {
            applyStageLayout();
        }

        private static void applyStageLayout()
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                Border? stage;
                Grid? hostGrid;
                string mode;
                lock (callLock)
                {
                    stage = callStage;
                    hostGrid = callHostGrid;
                    mode = surfaceMode;
                }
                if (stage == null)
                {
                    return;
                }
                probeSwap("layout", mode == "bar" ? cardHeightDip : -1);   // [CALLSWAP] probe: the native layout ran
                // The card height is a constant, and each read of the grid size has a fallback or a guard (> 0):
                // VisualElement.Height is -1 before the first arrange, and a margin computed from it would
                // leave the OPAQUE stage, which takes input, over the WHOLE window in "bar" mode.
                if (mode == "bar")
                {
                    /* The minimised call is a floating CARD BELOW the top bar of the app (the status-bar inset,
                     * the 56 dip bar and a gap), so that the top bar, the bottom navigation and every tab stay
                     * in reach in a call. Phone: the full width less a side inset. Desktop: a card of fixed
                     * width at the top right. The card sits UNDER the platform inset and does not grow by it,
                     * so call.html pads nothing in card mode. */
                    double topInset = 0;
                    #if IOS || MACCATALYST
                    // On iOS the host grid starts at the top of the SCREEN (edge to edge), and a Mac window can have
                    // a title-bar inset: the card is placed BELOW that inset and below the top bar of the app.
                    var win = UIKit.UIApplication.SharedApplication.ConnectedScenes
                        .OfType<UIKit.UIWindowScene>()
                        .SelectMany(s => s.Windows)
                        .FirstOrDefault(w => w.IsKeyWindow);
                    /* On the Mac NO window is key while another app is active, and a call answered then must
                     * still place the card below the inset. The fallback is the SAME window lookup as in
                     * SpixiContentPage (the platform view of MAUI's first window), not the first UIWindow of
                     * ConnectedScenes: the order of that list is not defined, and it can hold helper windows. */
                    if (win == null)
                    {
                        win = Application.Current?.Windows?.FirstOrDefault()?.Handler?.PlatformView as UIKit.UIWindow;
                    }
                    if (win != null)
                    {
                        topInset = win.SafeAreaInsets.Top;
                    }
#if MACCATALYST
                    /* On the Mac the native title bar is ABOVE the content of the app (the window inset is
                     * NOT part of this grid), so the window inset alone would place the card one title bar too
                     * low. Use the MEASURED overlap of the host grid with that inset, from the same helper as
                     * the --safe-top push to the pages. Not known (the grid is in no window yet): the window
                     * value above stays. */
                    double gridOverlap = SpixiContentPage.macTitlebarOverlap(hostGrid?.Handler?.PlatformView as UIKit.UIView);
                    if (gridOverlap >= 0)
                    {
                        topInset = gridOverlap;
                    }
#endif
#elif ANDROID
                    /* MainActivity does not pad the root view at the top, so this stage starts at the top of
                     * the SCREEN: the card is placed below the status-bar inset (and the top bar of the app). */
                    topInset = Spixi.MainActivity.TopInsetDip;
#endif
                    double top = topInset + appTopBarDip + cardGapDip;
                    stage.VerticalOptions = LayoutOptions.Start;
#if WINDOWS || MACCATALYST
                    /* Desktop: no native shape or shadow (a MAUI Border does not clip a WebView2, so a native
                     * radius would not round the card on Windows). On the Mac the transparent stage is the card
                     * PLUS a shadow margin on each side (cardShadowPadDip), and call.html draws the round card
                     * inset by --call-card-pad with its own shadow. On Windows the margin is 0: the stage IS the
                     * card. */
                    double pad = cardShadowPadDip;
                    double avail = hostGrid != null && hostGrid.Width > 0 ? hostGrid.Width - (2 * 16) : cardWidthDip;
                    stage.HeightRequest = cardHeightDip + (2 * pad);
                    stage.StrokeShape = new Microsoft.Maui.Controls.Shapes.RoundRectangle { CornerRadius = new CornerRadius(0) };
                    stage.Shadow = null;
                    stage.HorizontalOptions = LayoutOptions.End;
                    stage.WidthRequest = Math.Max(240, Math.Min(cardWidthDip, avail)) + (2 * pad);
                    stage.Margin = new Thickness(0, Math.Max(0, top - pad), Math.Max(0, 16 - pad), 0);
#else
                    stage.HeightRequest = cardHeightDip;
                    stage.StrokeShape = new Microsoft.Maui.Controls.Shapes.RoundRectangle { CornerRadius = new CornerRadius(cardRadiusDip) };
                    stage.Shadow = cardShadowFor("bar");   // never null on a phone (see cardShadowFor)
                    double sideL = cardSideDip, sideR = cardSideDip;
#if ANDROID
                    // a phone in landscape has the navigation bar or the cutout on a SIDE
                    sideL += Spixi.MainActivity.LeftInsetDip;
                    sideR += Spixi.MainActivity.RightInsetDip;
#endif
                    stage.HorizontalOptions = LayoutOptions.Fill;
                    stage.WidthRequest = -1;
                    stage.Margin = new Thickness(sideL, top, sideR, 0);
#endif
                }
                else
                {
                    // ring + the expanded call ("full"): full-window, square, no shadow.
                    stage.VerticalOptions = LayoutOptions.Fill;
                    stage.HorizontalOptions = LayoutOptions.Fill;
                    stage.HeightRequest = -1;
                    stage.WidthRequest = -1;
                    stage.StrokeShape = new Microsoft.Maui.Controls.Shapes.RoundRectangle { CornerRadius = new CornerRadius(0) };
                    stage.Shadow = cardShadowFor(mode);   // Android keeps a shadow of opacity 0 (the container stays); iPhone and desktop: null
                    stage.Margin = new Thickness(0);
                }
#if WINDOWS
                /* Windows (see winScrim): the WebView2 is only as big as the card.
                 * bar: the stage above IS the card (pad 0), and the WebView fills it.
                 * ring / full: the stage paints the native scrim over the app, and the WebView sits in the centre at
                 * the size of the card (the width is fixed here, call.html reports the height: ixian:callCardH). */
                if (stage.Content is ContentView winInner)
                {
                    if (mode == "bar")
                    {
                        stage.BackgroundColor = Colors.Transparent;
                        winInner.HorizontalOptions = LayoutOptions.Fill;
                        winInner.VerticalOptions = LayoutOptions.Fill;
                        winInner.WidthRequest = -1;
                        winInner.HeightRequest = -1;
                    }
                    else
                    {
                        double gw = hostGrid != null && hostGrid.Width > 0 ? hostGrid.Width : winCardWidthDip + 48;
                        double gh = hostGrid != null && hostGrid.Height > 0 ? hostGrid.Height : winCardEstimateDip + 48;
                        double ch;
                        lock (callLock)
                        {
                            ch = winCardH;
                        }
                        stage.BackgroundColor = winScrim;
                        winInner.HorizontalOptions = LayoutOptions.Center;
                        winInner.VerticalOptions = LayoutOptions.Center;
                        winInner.WidthRequest = Math.Max(240, Math.Min(winCardWidthDip, gw - 48));
                        winInner.HeightRequest = Math.Max(120, Math.Min(ch > 0 ? ch : winCardEstimateDip, gh - 16));   // a short window clamps the card; call.html scrolls it then
                    }
                }
                CallPage? groundPage;
                lock (callLock)
                {
                    groundPage = current;
                }
                groundPage?.applyWinGround();
                if (groundPage != null && groundPage.shellReady && hostGrid != null && hostGrid.Height > 0)
                {
                    string compact = hostGrid.Height < winCompactBelowDip ? "1" : "0";
                    if (groundPage.winCompactSent != compact)
                    {
                        groundPage.winCompactSent = compact;
                        Utils.sendUiCommand(groundPage, "setCallCompact", compact);   // the card then reports its height again
                    }
                }
#endif
            });
        }

#if WINDOWS
        /* The ground of the WebView2: opaque (WinUI 3 has no transparent one) and seen only in the round corners
         * of the card, so it is the colour BEHIND those corners: the app surface around the minimised card, the
         * scrim over the app surface around the ring or full card. Read from the live theme each time. */
        protected override Color webViewDefaultGround()
        {
            string mode;
            lock (callLock)
            {
                mode = surfaceMode;
            }
            Color s = Color.FromArgb(ThemeManager.getSurfaceColorString());
            if (mode == "bar")
            {
                return new Color(s.Red, s.Green, s.Blue, 1f);
            }
            float a = (float)winScrimAlpha;
            return new Color(
                s.Red * (1 - a) + (17f / 255f) * a,
                s.Green * (1 - a) + (18f / 255f) * a,
                s.Blue * (1 - a) + (19f / 255f) * a,
                1f);
        }

        private void applyWinGround()
        {
            try
            {
                if (webView?.Handler?.PlatformView is MauiWebView wv2)
                {
                    wv2.DefaultBackgroundColor = webViewDefaultGround().ToWindowsColor();
                }
            }
            catch (Exception ex)
            {
                Logging.warn("CallPage: WebView2 ground not applied: " + ex.GetType().Name);
            }
        }
#endif

        protected override bool OnBackButtonPressed()
        {
            // The ways out of a ring are Accept, Decline, the timeout and the end by the peer. Back is taken
            // ONLY while a ring is really presented: a modal that outlived its call (the not-on-top branch of
            // hideSurface) must stay dismissable and not block the app.
            if (isRingPresented())
            {
                forwardBackToShell();   // the modal ring closes an open decline sheet too
                return true;
            }
            return false;
        }
    }
}
