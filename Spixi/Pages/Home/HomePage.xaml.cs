using IXICore;
using IXICore.Activity;
using IXICore.SpixiBot;   // ★ MUTE-UX: SpixiBotActionCode for the group/bot mute action
using IXICore.Meta;
using IXICore.Network;
using IXICore.Streaming;
using IXICore.Streaming.Models;
using IXICore.Utils;
using Microsoft.Maui;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.ApplicationModel.DataTransfer;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Devices;
using Microsoft.Maui.Storage;
using Spixi;
using SPIXI.Interfaces;   // #265: SpixiImageData (the in-shell group-avatar pick)
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.MiniApps;
using SPIXI.VoIP;   // #265: the missed-call excerpt derivation uses VoIPManager.hasSession
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class HomePage : SpixiContentPage
    {
        private static HomePage? _singletonInstance;

        private SpixiContentPage? detailContent = null;
        /* ★ perfb1 P-13 (PhoneNoEmptyDetail): null on a phone display with the switch ON — built at the first wide layout
         * (buildDefaultDetailOnFirstWide). Switch OFF: built here, at the same moment as before (EmptyDetailRules). */
        private SpixiContentPage? defaultDetailContent = EmptyDetailRules.constructAtStart(SpixiFlags.PhoneNoEmptyDetail, phoneForEmptyDetail()) ? new EmptyDetail() : null;

        private object refreshLock = new object();

        public static HomePage Instance(bool force_new = false)
        {
            if (force_new)
            {
                if (_singletonInstance != null)
                {
                    _singletonInstance.stop();
                    _singletonInstance = null;
                }
            }
            if (_singletonInstance == null
                || !_singletonInstance.running)
            {
                _singletonInstance = new HomePage();
            }
            return _singletonInstance;
        }

        /* AND-1 (#329, first Android run 2026-08-11): READ-ONLY accessor — returns
         * the existing instance or null, NEVER constructs. Instance() constructing
         * on first touch is correct only for the App-start assignment (App.xaml.cs,
         * wallet present + decrypted); every caller that merely pokes the LIVE page
         * must use this instead. The Android boot fired RequestedThemeChanged →
         * reloadAllPages → Instance() → HomePage ctor → Node.start() on a
         * WALLET-LESS install → the getWalletStorage NRE storm over the onboarding
         * carousel (fatal dialog + 1 Hz TransactionInclusion re-throws). Latent on
         * every platform; Android's boot-time theme event was the first to fire it. */
        public static HomePage? InstanceOrNull()
        {
            return _singletonInstance;
        }

        private ushort transactionFilter = 0; // 0-All 1-Sent 2-Received

        private string currentTab = "tab1";
        // #285 one-shot: set by reloadShell() so the reloaded shell's boot-time
        // ixian:tab:tab1 (shell Fix #8) does not run the #240 overlay-exit sweep
        // and tear down the settings pane the language pick lives in.
        private bool suppressNextTabOverlayExit = false;
        // #288 review (break-my-verdict): epochs reloadShell so a belt started by an
        // EARLIER reload cannot clear a suppression flag armed by a LATER one.
        private int reloadShellGen = 0;
        // PERF (Damir F5 2026-08-13: "apps performance ... always reloads some images,
        // flickers"): tab3 used to force loadApps(true), so EVERY switch to Apps re-pushed
        // clearApps + addApp×N — each addApp carrying a ~240 KB data-URI icon — and
        // reloadScreen()'d every live chat page, for a list that had not changed. This
        // latch keeps the FIRST entry into a fresh shell forcing (nothing has been fed to
        // that document yet); afterwards the normal shouldRefreshApps gate decides.
        // Reset in onLoaded() — a new document knows nothing about the old one's rows.
        //
        // #340 audit (C-MAJOR-1/2): the forced push per tab3 entry was ALSO the self-heal for
        // every "shell rows and C# disagree" state, and this latch removed it — so a lost or
        // interleaved push is now permanent for the session instead of transient. Three
        // hardenings, all in this file: (a) reset on the DOCUMENT dying (reload/reloadShell)
        // as well as on the new one announcing itself via onLoaded — ixian:onload is a known
        // racy handshake on WinUI, and apps was the one surface with no other recovery;
        // (b) the flag is set AFTER the push loop, not before, so a push that never lands
        // cannot latch; (c) volatile + appsPushLock, because loadApps runs on the UI thread
        // (tab entry) AND on Node.updateUILoop's thread-pool tick (updateScreen) with no
        // marshalling — two interleaved runs let one run's clearApps drop rows the other had
        // already delivered, and the latch then made that short list stick.
        private volatile bool appsPushedToShell = false;
        /* ★ #1132 lever 2: the wallet twin of appsPushedToShell — every Wallet tab entry used to FORCE a full re-push
         * (`[P1] wallet txpush rows=50 force=1`, 67 ms C# + 2 dropped frames per visit). Same lifecycle: reset where the
         * apps latch resets (onLoaded · reload · reloadShell), set AFTER the row loop to `pageLoaded`. The two inputs a
         * row renders that no dirty flag carried — contact names and the fiat price — are remembered per push
         * (txPushedNameSig / txPushedFiat) and re-raise the gate when they move (raiseTxDirtyIfRowsStale). */
        /* ★ #46 r1 A-N5: the latch is a document GENERATION (OpenPerfRules.walletLatchAfterBurst / walletDocumentFed) —
         * txDocGen is bumped wherever the rows die, a burst latches the generation it read BEFORE its rows, so a burst that
         * straddles a reload latches the old one and can never mark the fresh document fed. */
        private int txDocGen = 0;
        private int txPushedGen = OpenPerfRules.WalletNotFed;
        private bool txPushedToShell => OpenPerfRules.walletDocumentFed(System.Threading.Volatile.Read(ref txPushedGen), System.Threading.Volatile.Read(ref txDocGen));
        private long txPushedNameSig = 0;                 // Interlocked: written on the pool flush, read on the UI thread and the tick
        private volatile IxiNumber? txPushedFiat = null;
        private readonly object appsPushLock = new object();
        // ★ #46 loop m14: the wallet flush needs the SAME serialization loadApps got after
        // #340, for the same reason. loadTransactions runs on the UI thread (a filter tap,
        // tab entry) AND on Node.updateUILoop's thread-pool tick, with no marshalling. Two
        // interleaved runs let one run's clearPaymentActivity drop rows the other had
        // already delivered, and — new since #506③ — let the FIRST run's
        // clearPaymentActivityDone open the zero gate in the middle of the second run's
        // burst. open() also cancels the shell's 400 ms quiet-window belt, which used to
        // cover exactly this case, so the empty state paints over a populated wallet.
        // Dedicated lock, like appsPushLock, to stay out of the chats/contacts lock order.
        //
        // ★ ROUND 2 — THE LOCK ALONE TRADED A RACE FOR A FREEZE, AND THE FREEZE IS WORSE.
        // loadApps holds this lock over a BOUNDED body: the installed-app count.
        // loadTransactions holds it over an UNBOUNDED one: getActivitiesBySeedHashAndType
        // with count 0 reads the whole activity history, and each row then costs one
        // getActivityById under Ixian-Core's storage lock. The tick runs that scan on
        // Node.updateUILoop's pool thread every 2 s. A user who taps the Wallet tab or a
        // filter chip used to run the same scan ON THE UI THREAD, and with the lock added
        // they also waited for the tick's scan first. That is a visible freeze on the tap.
        // The fix is not a smaller lock. loadTransactions must simply never run on the UI
        // thread — see the dispatch at the top of the method. The lock then costs the UI
        // thread nothing, because the UI thread no longer takes it.
        // ⚠ NOTE FOR WHOEVER REVIVES SPLIT VIEW: detailContent.updateScreen() is called
        // inside BOTH appsPushLock and txPushLock. detailContent is dead today — it is
        // only ever assigned null (:37, :3543) — so the call is unreachable and the two
        // locks cannot interact. The instant a split view assigns it, one detail page that
        // calls back into loadApps and loadTransactions inverts the two lock orders and
        // deadlocks the tick against a tap. Do not build for it now. Do read this first.
        private readonly object txPushLock = new object();
        /* ★ #1166 P-04: the avatar of each chats / requests / contacts row is pushed ONCE per address per document
         * (`setAvatarFor`, again only when it changed) and the rows carry "" in their avatar argument. The ledger keeps
         * address → length:hash (ChatsListRules.cs, executed in scripts/csh); it is reset wherever the document dies —
         * the same three places as appsPushedToShell (onLoaded · reload · reloadShell). */
        private readonly AvatarLedger avatarLedger = new AvatarLedger();
        private bool hideBalance = false;

        private bool running = false;

        private bool fromSettings = false;
        private static int excerptDiagLogged = 0;   // ★ review MINOR-5: the [EXCERPTDIAG] cap (12 lines/process)
        private bool fromChat = false;
        // AND-29 (#336): true while a WebView-internal home takeover (contacts/new-chat,
        // wallet Receive/Send) is open — pushed by the shell via ixian:homeoverlay so
        // hardware back closes it instead of exiting the app.
        private bool homeShellOverlayOpen = false;
        /* ★ L6 review MAJOR-2: the same push now carries a LEVEL, and 2 means a
         * FULL-SHELL TAKEOVER (contacts, wallet Receive/Send) rather than a sheet.
         * It exists for systemBarSurfaceColorString below: a takeover is an opaque
         * --surface-screen cover from y=0, and this page otherwise paints the status
         * bar with the WALLET HERO colour whenever currentTab is tab2. */
        private bool homeShellTakeoverOpen = false;

        // D1 (#240): native resizable left pane. The boundary sits between two
        // ISOLATED WebViews (#221 model), so the divider must be native — a thin
        // pan-grip at the right edge of column 0 resizes the chats/list pane
        // against the detail pane. Demo grammar (desktop-split-spec §1): 280–520,
        // double-click resets; width persisted across restarts.
        private const double leftPaneMinWidth = 280;
        private const double leftPaneMaxWidth = 624;   // #243: 520 + 20% (Damir)
        private const double leftPaneDefaultWidth = 440;   // ★ fixb2 item 2 (🟡 dial): 400 + 40 — the double-click reset AND the first-run default
        // #245: the home shell's desktop nav rail is 72 CSS px (#237 r2 dial); CSS px
        // == DIPs in the WebView at default zoom, so the Account peer-pane insets by
        // this much to keep the rail visible. Single source C#-side; if the rail is
        // ever re-dialed in bottomnav.css, update BOTH (flagged in the spec).
        private const double railWidthDip = 72;
        private double leftPaneWidth = leftPaneDefaultWidth;
        private double panStartPaneWidth = leftPaneDefaultWidth;

        /* Unit 6 (#247): chat-info as an integrated desktop PANE — a ContactDetails
         * overlay (its OWN WebView, shell side of the #221 wall) pinned to mainGrid
         * col 2 BESIDE the open conversation. Coordination is C#-only: the
         * conversation emits ixian:details, this page hosts/closes the pane. */
        private const double infoPaneWidth = 360;      // Damir dial
        private const double infoPaneMinWidth = 280;   // below this the pane closes/degrades
        private const double detailMinWidth = 320;     // conversation keeps at least this
        private bool infoPaneCol2Pending = false;      // set at push, consumed at present
        private bool infoPaneCol2Open = false;         // col 2 currently expanded
        /* ★ S9 A3 #1179 (a) (#1247): the col-2 info pane FOLLOWS a chat switch (desktop) — the address of the chat it
         * follows (set in onChat, consumed when the new pane presents), the pane it replaces, and "present the new pane
         * with NO column motion" (the column is already at its width). UI thread. */
        private readonly S9FixRules.InfoPaneFollow infoPaneFollow = new S9FixRules.InfoPaneFollow();   // ★ #46 r1 (MAJOR-1): lives until pane B presents
        private ContactDetails? infoPaneFollowFrom = null;
        private bool infoPaneSwapNoMotion = false;
        private int infoPaneFollowRun = 0;
        /* ★ #1166 lever 7 (#1165 (3)) — HOW THE DESKTOP INFO PANE ARRIVES. ONE TOKEN, TWO PATHS:
         *   "width" — col 2 runs 0 → pane width on the slide clock (SpixiContentPage.slideInMs / slideInEasing, 220 ms);
         *             the pane is laid out at its full width and CLIPPED by the column (the info shell never reflows);
         *             it fades on the same clock. Close = the reverse on the exit clock (slideOutMs, CubicIn, 160 ms).
         *             Damir's pick, with its stated cost: one WebView2 resize + a chat reflow PER FRAME.
         *   "push"  — the fallback (docs/sheets/session4/README.md option 3): the opaque pane travels its full width
         *             over the chat with col 2 at 0, and the column widens ONCE at the end; close collapses the column
         *             at once and the pane travels out.
         * The walk decides (the `[P1] frames infopane` / `infopane-close` lines + the eye): dropped frames or a blank
         * edge → change "width" to "push" here. Nothing else changes. Any other value = "width". */
        private const string InfoPaneMotion = "width";
        private const string InfoPaneAnim = "infopane-col";   // the MAUI animation handle on this page
        private ContactDetails? infoPaneCol2Page = null;      // the pane that owns col 2 (set at present, cleared at collapse)
        private int infoPaneMotionRun = 0;                    // the run a finish callback belongs to (a newer run wins)
        private bool paneDividerPanning = false;
#if WINDOWS || MACCATALYST
        private readonly FixB1Rules.DividerLine paneDividerLineState = new FixB1Rules.DividerLine();   // ★ fixb1 item 4 (P51): hover / drag
#endif

        public bool devMode = false;

        // ★ Loop r1 (#357 r2): volatile like appsPushedToShell one screen up — written on the UI
        // thread (onLoaded, reload, reloadShell), read+written on Node.updateUILoop's pool tick.
        private volatile bool warningDisplayed = false;
        private int connectivityWarningDelayCounter = 0;

        /* ★ N70 (#402): the update notice never appeared when the app STARTED OFFLINE.
         * UpdateVerify checks once at start and then sleeps its whole period
         * (Config.cs:47 — one hour), so a session that began with no network showed
         * nothing until that hour elapsed or the app was restarted. Inherited
         * behaviour; #383 is what made it visible.
         * `sawOffline` is the EDGE detector — `warningDisplayed` is not, because the
         * offline state is only DISPLAYED after a delay cycle, so a short outage sets no
         * flag while still leaving the version answer stale. One re-arm per session. */
        private bool sawOffline = false;
        private bool updateCheckRearmed = false;

        /* #440/#443/#451: blockchain-scan progress.
         *
         * `scanOriginBlock` is where the CURRENT catch-up started. ★ #451, Damir on
         * device: it used to be the first height each RUN observed, so closing the app at
         * 6% and reopening it showed 0% again — the scan had genuinely kept its place
         * (TransactionInclusion resumes from the highest stored header) and only the BAR
         * forgot. It measured "how far since I opened the app" instead of "how far
         * through this catch-up". So it is PERSISTED now, and it belongs to the catch-up,
         * not to the session: written when we first fall behind, kept across restarts,
         * and CLEARED once we are current so the next real gap starts from zero again.
         *
         * The two `last` fields make the 1 Hz push change-only. */
        private const string SCAN_ORIGIN_PREF = "scanOriginBlock";
        // Matches the shell's HIDE_LAG, so the anchor lives exactly as long as the strip
        // can be visible. Kept in both places on purpose — the shell must work against an
        // exe that does not send this at all.
        private const ulong SCAN_CURRENT_LAG = 2;
        /* ★ F6 (2026-08-22, Damir on device: "the scan row appears and disappears at
         * random"). How far BELOW our own height a reported network target may sit before we
         * stop believing it. Being genuinely a block or two ahead of the peer majority is
         * normal; being 700 000 ahead is not — see the SCANDIAG evidence in
         * docs/f5-verdict-2026-08-22.md §3. 16 is far outside the legitimate range and far
         * inside the observed garbage. */
        private const ulong SCAN_TARGET_STALE_MARGIN = 16;
        private bool scanOriginLoaded = false;
        private ulong scanOriginBlock = 0;
        private ulong lastScanCurrent = ulong.MaxValue;
        private ulong lastScanTarget = ulong.MaxValue;
        /* #456: read once per process. A wallet GENERATED on this device has no history
         * behind it, so the shell may suppress the scan row while that wallet is also
         * empty and unfunded — "checking for your transactions" is noise when there is
         * provably nothing to check for. See the LaunchPage create/restore sites for why
         * this preference has to exist: nothing else in the app can tell a new wallet
         * from a restored one. */
        private bool walletCreatedHere = Preferences.Default.Get("walletCreatedHere", "") == "1";

        // Interal cache object to store contact status items
        private struct contactStatusCacheItem
        {
            public Address address;
            public bool online;
            public int unread;
            public string excerpt;
            public long timestamp;
        }
        private static List<contactStatusCacheItem> contactStatusCache = new List<contactStatusCacheItem>();
        private HomePage()
        {
            Node.preStart();

            InitializeComponent();
            NavigationPage.SetHasBackButton(this, false);
            NavigationPage.SetHasNavigationBar(this, false);
            this.Title = "Spixi";
            webView.Opacity = 0;

            // #225: HomePage hosts the redesigned screens as flicker-free OVERLAYS
            // (own WebView each — SECURITY.md §1 intact) instead of pushed pages.
            setOverlayHost(this);

            devMode = Preferences.Default.Get("devMode", false);

            hideBalance = (bool)Preferences.Default.Get("hidebalance", false);
            SpixiLocalization.addCustomString("miniAppsStartNoteHidden", Preferences.Default.Get("miniAppsStartNoteHidden", false) ? "true" : "false");
            SpixiLocalization.addCustomString("devMode", devMode ? "true" : "false");
            SpixiLocalization.addCustomString("hourCycle", Utils.deviceHourCycle());   // ★ Session I: the device's 12/24-hour setting reaches every generated document
            SpixiLocalization.addCustomString("apps-not-sure-text", string.Format(SpixiLocalization.getLocalizedString("apps-not-sure-text"), Config.spixiAppsUrl));

            loadPage(webView, "index.html");

            if (defaultDetailContent != null)   // ★ perfb1 P-13: null = deferred to the first wide layout
            {
                rightContent.Content = defaultDetailContent.Content;
            }

            // D1 (#240): divider gestures + persisted pane width. The grip is a
            // native BoxView pinned to column 0's trailing edge (HomePage.xaml) —
            // it never overlaps the column-1 overlays (chat/Account panes), and a
            // full-span overlay/lock stage is added AFTER it, so a takeover or an
            // in-place lock always covers the grip (#230 ordering intact).
            leftPaneWidth = clampLeftPaneWidth(Preferences.Default.Get("leftPaneWidth", leftPaneDefaultWidth));
            var dividerPan = new PanGestureRecognizer();
            dividerPan.PanUpdated += onPaneDividerPan;
            paneDivider.GestureRecognizers.Add(dividerPan);
            var dividerReset = new TapGestureRecognizer { NumberOfTapsRequired = 2 };
            dividerReset.Tapped += (s, ev) =>
            {
                leftPaneWidth = leftPaneDefaultWidth;
                applyLeftPaneWidth();
                Preferences.Default.Set("leftPaneWidth", leftPaneWidth);
                updateInfoPaneWidth();   // ★ fixb2 item 2 (#46 r1 O2): as the pan's Running arm — keep the conversation >= detailMinWidth (#247)
            };
            paneDivider.GestureRecognizers.Add(dividerReset);

#if WINDOWS
            // #242 (Damir F5: "no cursor change, hard to catch"): give the grip the
            // ↔ resize cursor. MAUI has no cross-platform cursor API; on WinUI the
            // cursor lives on UIElement.ProtectedCursor (protected → reflection, the
            // established WinUI-3 workaround). Presentation-only; try/catch so a
            // WinAppSDK rename can never take the app down.
            paneDivider.HandlerChanged += (s, ev) =>
            {
                try
                {
                    if (paneDivider.Handler?.PlatformView is Microsoft.UI.Xaml.UIElement el)
                    {
                        var prop = typeof(Microsoft.UI.Xaml.UIElement).GetProperty(
                            "ProtectedCursor",
                            System.Reflection.BindingFlags.Instance
                            | System.Reflection.BindingFlags.NonPublic
                            | System.Reflection.BindingFlags.Public);
                        prop?.SetValue(el, Microsoft.UI.Input.InputSystemCursor.Create(
                            Microsoft.UI.Input.InputSystemCursorShape.SizeWestEast));
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("paneDivider cursor: " + ex.Message);
                }
            };
#endif
#if MACCATALYST
            /* ★ #980 (M2): the Mac half of the ↔ affordance (SMacCursor). MAUI's
             * PointerGestureRecognizer is the hover signal on Catalyst (UIHoverGestureRecognizer). */
            var dividerHover = new PointerGestureRecognizer();
            dividerHover.PointerEntered += (s, ev) => { Spixi.SMacCursor.hovered = true; Spixi.SMacCursor.pushResizeLeftRight(); };
            dividerHover.PointerExited += (s, ev) => { Spixi.SMacCursor.hovered = false; if (!paneDividerPanning) Spixi.SMacCursor.pop(); };
            paneDivider.GestureRecognizers.Add(dividerHover);
#endif
#if WINDOWS || MACCATALYST
            /* ★ fixb1 item 4 (P51): the divider line (HomePage.xaml paneDividerLine) shows in the accent of the active theme
             * while the pointer is on the grip and for the whole drag (FixB1Rules.DividerLine, executed in csh). PointerMoved
             * shows it again after a drag ended on the grip. Switch SpixiFlags.DividerHoverLine OFF = no recognizer, no
             * handler, the line never shows (the old behaviour). On the Mac the line rides on the cursor's own hover
             * recognizer above (one hover recognizer on the grip; its cursor handlers stay as they are); Windows had none. */
            if (SpixiFlags.DividerHoverLine)
            {
#if MACCATALYST
                PointerGestureRecognizer dividerLineHover = dividerHover;
#else
                PointerGestureRecognizer dividerLineHover = new PointerGestureRecognizer();
                paneDivider.GestureRecognizers.Add(dividerLineHover);
#endif
                dividerLineHover.PointerEntered += (s, ev) => { paneDividerLineState.hoverEnter(); applyPaneDividerLine(); };
                dividerLineHover.PointerMoved += (s, ev) => { paneDividerLineState.hoverEnter(); applyPaneDividerLine(); };
                dividerLineHover.PointerExited += (s, ev) => { paneDividerLineState.hoverExit(); applyPaneDividerLine(); };
            }
#endif

            SizeChanged += OnPageSizeChanged;

            if (!running)
            {
                running = true;

                /* ★ D-9 (Damir, 2026-08-15): A CRASH THAT COULD NOT ANNOUNCE ITSELF.
                 * He restarted after a delete-account and got a BLACK SCREEN — no error,
                 * no dialog, nothing. The debugger caught an unhandled exception in this
                 * lambda, with Spixi.WinUI.App.InitializeComponent still on the stack.
                 * The catches below are total, so the ONLY way an exception escapes is if
                 * the REPORTING throws: displaySpixiAlert hosts on
                 * Application.Current.MainPage, and this runs while MainPage is still
                 * being assigned. On WinUI a ContentDialog with no usable XamlRoot throws.
                 * So the error path died while describing the error.
                 * Rules now: LOG FIRST — the log is the only channel guaranteed to work —
                 * and never let the alert take the process down with it.
                 * ⚠ This does NOT fix the underlying start failure. That is D-6: an
                 * account wipe leaves the wallet behind, so startup skips the launch page
                 * and comes straight here to a HomePage whose account data is gone. This
                 * only guarantees that any future start failure is VISIBLE. */
                Task.Run(async () =>
                {
                    try
                    {
                        /* ★★ #46 loop O (L11 F1) — A FALSE "Fatal exception" ON A LANGUAGE
                         * CHANGE. Damir, F5 2026-08-29: a native "Fatal exception" dialog,
                         * then a blank dark screen, after he changed the language back to
                         * English. `Node.start()` (Node.cs:215) returns false for TWO
                         * different things: "the node is already running", and a real start
                         * failure. This block treated both as fatal and returned BEFORE
                         * `Node.connectToNetwork()`.
                         *
                         * `running` in HomePage is an INSTANCE field, and a language change
                         * builds a SECOND HomePage (Instance() rebuilds when the singleton is
                         * null or not running). So this block re-enters on an already-running
                         * node.
                         *
                         * ★★ ROUND 2 (review-cs MAJOR-1) — `Node.isRunning` ALONE IS NOT THE
                         * SIGNAL, AND ROUND 1 COULD HAVE HIDDEN A REAL FAILURE.
                         * `Node.start()` assigns `running = true` at Node.cs:307, nine lines
                         * BEFORE its first failure return at Node.cs:316, and no failure path
                         * clears it. So a genuinely FAILED start leaves `running == true`.
                         * The next HomePage would read that as "already running", show no
                         * dialog and start nothing: the app boots on a dead node in silence.
                         * That state is not hypothetical — App.xaml.cs:1373-1378 records it
                         * from a real device log (fatalexception.txt, 2026-08-24 12:28:00).
                         *
                         * ★★ ROUND 3 (review3-cs MAJOR-1) — ROUND 2 PUT THE SECOND TERM ON
                         * THE WRONG SIDE OF THE THROW SITE, AND THIS COMMENT SAID SO IN
                         * WORDS THAT WERE NOT TRUE. It claimed `startCounter` was
                         * incremented "past the wallet read". It was not: `startCounter++`
                         * sat ABOVE `SPushService.initialize()`, above the wallet read and
                         * above the unfenced `SPushService.setTag()`. The wallet read is the
                         * exact statement the device log names as the zombie's throw site,
                         * so the state this test was added to EXCLUDE satisfied both terms,
                         * and the app booted silently onto a node that never connected.
                         * `EnsureNodeRunning` could not repair it either: the status is
                         * `warmUp`, not `stopped`, so App.xaml.cs:1404 falls to "Node is
                         * already running".
                         *
                         * `Node.start()` now increments `startCounter` as its LAST statement
                         * before `return true` (Node.cs). So the term means what it always
                         * claimed to mean: a start COMPLETED at least once this
                         * process-life. App.xaml.cs:1399 asks the same question the same way.
                         *
                         * ★★ AND A COMPLETED START IS NOT A CONNECTED NODE. `Node.start()`
                         * never calls `connectToNetwork()`; all three callers of start() make
                         * that call themselves (App.xaml.cs:381, App.xaml.cs:1426 and :402
                         * below). A throw inside that step leaves `running == true` and
                         * `startCounter > 0` on a node that never reached the network — the
                         * same silent boot, one door further along. `Node.connectCounter`
                         * (Node.cs) is incremented by the last statement of
                         * `connectToNetwork()`, so the three terms together answer
                         * "is this node up AND did this process connect it":
                         *   · running && startCounter > 0 && connectCounter > 0 → a healthy
                         *     node. Not a failure.
                         *   · running && (startCounter == 0 || connectCounter == 0) → the
                         *     half-started node. Fall through: Node.start() answers false
                         *     ("already running") and the fatal dialog is shown, which is
                         *     honest — the user is told, instead of being handed a dead app.
                         *   · !running → the node was stopped. Fall through and start it
                         *     again; a stale connectCounter cannot be read, because
                         *     `isRunning` gates it.
                         * ⚠ WHY THE ZOMBIE ARM ONLY REPORTS AND DOES NOT REPAIR. Repairing
                         * it means stopping a half-started node and starting it again, over
                         * Ixian-Core services that are FROZEN at 097341a and absent from this
                         * checkout, and `Node.stop()` itself early-returns on `!running`.
                         * That is BE row CORE-6. Until it is answered the honest act is to
                         * say so, not to guess.
                         *
                         * ★★ ROUND 2 (review-cs MAJOR-2) — WHY connectToNetwork() IS STILL
                         * NOT CALLED ON THE ALREADY-RUNNING ARM. Verified at source, because
                         * the review claimed the tree answers this in the opposite direction:
                         *   · App.xaml.cs:1404-1427 and App.xaml.cs:360-381 both call
                         *     `Node.connectToNetwork()` ONLY after a successful `Node.start()`
                         *     on a node whose status was `stopped` or `stopping`.
                         *   · No site in this tree calls `connectToNetwork()` on a node that
                         *     is already running. There is no precedent to follow.
                         *   · `Node.connectToNetwork` (Node.cs:385) calls
                         *     `StreamClientManager.start()` and `NetworkClientManager.start(2)`.
                         *     Both live in Ixian-Core, which is FROZEN at 097341a and is not
                         *     in this checkout, so "is a second start() safe" cannot be
                         *     answered here. That is BE row CORE-5.
                         * ⚠ AND THE OLD COMMENT'S DIAGNOSIS IS WITHDRAWN. It said the
                         * skipped connectToNetwork() left the stream session down, and that
                         * this caused the decrypt and SpixiMessage parse errors in the log.
                         * Nothing in this tree shows a HomePage rebuild dropping the stream
                         * session; the node keeps running and nothing disconnects it. The
                         * cause of that error storm is NOT established here. Do not re-open
                         * this arm on the strength of that sentence. */
                        if (Node.isRunning && Node.startCounter > 0 && Node.connectCounter > 0)
                        {
                            Logging.info("HomePage start block re-entered on a running, started and connected node — not a failure.");
                        }
                        else if (!Node.start())
                        {
                            Logging.error("Node.start() returned false. isRunning={0} startCounter={1} connectCounter={2}",
                                Node.isRunning, Node.startCounter, Node.connectCounter);
                            await safeFatalAlert("Fatal exception", "Fatal exception has occurred, please send the log files to the developers.");
                            return;
                        }
                        else
                        {
                            Node.connectToNetwork();
                        }
                    }
                    catch (IOException e)
                    {
                        Logging.error("Fatal IO error has occurred: " + e);
                        string ioErrorMessage = "Fatal error has occurred. This may be due to insufficient disk space. Please check your device storage and send the log files to the developers.\n\nError: " + e.Message;
                        await safeFatalAlert("Fatal Exception", ioErrorMessage);
                    }
                    catch (Exception e)
                    {
                        Logging.error("Fatal error has occurred: " + e);
                        await safeFatalAlert("Fatal Exception", "Fatal error has occurred. Please send the log files to the developers.\n\nError: " + e.Message);
                    }
                });
            }
        }

        /* ★ D-9: an alert that cannot be presented must not kill the process.
         * The message is already in the log by the time this runs, so a swallowed
         * presentation failure loses nothing — while an unhandled one loses everything,
         * because it takes the app down to a black screen with no explanation. */
        private async Task safeFatalAlert(string title, string body)
        {
            try
            {
                await displaySpixiAlert(title, body, "OK");
            }
            catch (Exception alertEx)
            {
                Logging.error("Could not present the fatal-error alert (the app is likely still starting): " + alertEx);
            }
        }

        /* ★★ #836 / AND-41 — THE SHELL CANNOT SEE `rightContent.IsVisible`, AND IT HAS TO.
         * #827 moved Add contact and Add app into this shell to kill the cold Chromium
         * boot (#803: 130–230 ms on the main thread). That removed the C# page push and,
         * with it, the #256 M7 desktop routing that landed both screens in the DETAIL
         * COLUMN — Damir, on Windows: "add app on windows no longer opens in pane".
         * The honest shape is a FORK, not a revert: the boot cost is what makes the push
         * wrong on a phone, and the pane is what makes it right on a desktop. So the shell
         * takes over when there is no pane and asks for the page when there is one.
         * ⚠ IT CANNOT BE `data-desktop`. That flag is the #228 PLATFORM flag, constant
         * across resize — a narrow desktop window has it set while `rightContent` is
         * hidden, so gating on it would push a full-window page (column -1) and hand back
         * exactly the cold boot #827 removed. The signal has to be the live pane state,
         * which only C# holds, so C# says it.
         * ⓘ Pushed on CHANGE only: this handler runs on every resize tick, and the shell
         * needs an edge, not a stream. `-1` means "never pushed", so the first call always
         * sends — including the one that follows onLoaded's re-arm below. */
        private int paneAvailablePushed = -1;

        private void pushPaneAvailable()
        {
            int now = rightContent.IsVisible ? 1 : 0;
            if (now == paneAvailablePushed) return;
            paneAvailablePushed = now;
            Utils.sendUiCommand(this, "setPaneAvailable", now.ToString());
        }

        /* ★ #923 (Damir, 2026-09-22: "single pane on landscape") — A PHONE IS ONE PANE IN EVERY
         * POSTURE. The split below keyed on the page WIDTH alone (`Width < 700` dp), and a phone
         * held landscape is 915 dp wide: the chats list dropped into a ~400 dp column beside the
         * welcome pane, and a conversation opened as a ~515 × 412 dp slot (the #922 review found
         * it — nobody had rotated a phone against this line). The rule is now the DEVICE's: a
         * display whose SHORT side is under PHONE_SHORT_SIDE_DIP is a phone and stays single-pane
         * at any width; tablets (short side ≥ 600) and desktop windows keep the split at 700.
         * ★ 600 is the SAME constant the shells use (`landscape-runtime.js` PHONE_SHORT_SIDE_MAX)
         * so the rail and the pane agree on what a phone is — a pin holds the two equal.
         * ⓘ Read from `DeviceDisplay.MainDisplayInfo` in device-independent units (pixels ÷
         * density), the short side so rotation does not flip the answer. Any failure to read the
         * display is NOT a phone (the old width rule then decides) — a desktop must never lose
         * its panes to a missing display record. */
        private const double PHONE_SHORT_SIDE_DIP = 600;

        private static bool isPhoneDisplay()
        {
            /* ★ #926 (r-review MAJOR-2): a MOBILE rule. On WinUI MainDisplayInfo is the
             * monitor in pixels with Density = DPI ÷ 96, so a 1920 × 1080 laptop at 200 %
             * reads a short side of 540 and would have been "a phone" — single-pane at every
             * width, no chat beside the list, no Account pane. Same platform test the #348
             * review chose (MAJOR-10: platform, never Idiom); the shells' half already
             * refuses `data-desktop`. */
            if (DeviceInfo.Platform != DevicePlatform.Android && DeviceInfo.Platform != DevicePlatform.iOS)
            {
                return false;
            }
            try
            {
                var d = DeviceDisplay.MainDisplayInfo;
                if (d.Density <= 0 || d.Width <= 0 || d.Height <= 0) return false;
                return Math.Min(d.Width, d.Height) / d.Density < PHONE_SHORT_SIDE_DIP;
            }
            catch (Exception)
            {
                return false;
            }
        }

        /* ★ perfb1 P-13: the rule's "phone display" input. The display is read only with the switch ON (OFF = no read). */
        private static bool phoneForEmptyDetail()
        {
            return SpixiFlags.PhoneNoEmptyDetail && isPhoneDisplay();
        }

        /* ★ perfb1 P-13: the deferred EmptyDetail is built here, at the first wide layout (OnPageSizeChanged, main thread),
         * once — the rule refuses when the page exists. From then on it behaves as before (theme push, removeDetailContent). */
        private void buildDefaultDetailOnFirstWide()
        {
            if (!EmptyDetailRules.constructNow(SpixiFlags.PhoneNoEmptyDetail, phoneForEmptyDetail(), true, defaultDetailContent != null))
            {
                return;
            }
            defaultDetailContent = new EmptyDetail();
            rightContent.Content = defaultDetailContent.Content;
        }

        private void OnPageSizeChanged(object? sender, EventArgs? e)
        {
            if (Width < 700 || isPhoneDisplay())
            {
                // Show only main pane
                mainGrid.ColumnDefinitions[0].Width = GridLength.Star;
                //mainGrid.ColumnDefinitions[1].Width = new GridLength(0);
                mainGrid.ColumnDefinitions[1].Width = new GridLength(0);
                setInfoColumnNow(0);   // #247 info pane · ★ #1166 lever 7: stops a running column motion first
                rightContent.IsVisible = false;
                paneDivider.IsVisible = false;   // D1: no divider in single-pane
#if WINDOWS || MACCATALYST
                paneDividerLineState.dragEnd();   // ★ fixb1 item 4: the line goes with the grip (dragEnd clears drag AND hover)
                paneDividerLine.IsVisible = false;
#endif
                removeDetailContent(false);
                // #225-M2: column-pinned overlays (chat col 1, info col 2) would strand
                // invisible-but-open in a zero-width column — re-home them full-span
                // (the mobile takeover presentation). Property flips only, no re-attach;
                // infoPaneCol2Open stays set so re-widening restores the pane.
                SpixiContentPage.relayoutPinnedOverlays(false);
                relayoutAccountPane(false);   // ★ #1080 F7
            }
            else
            {
                // Show both panes — D1 (#240): column 0 uses the persisted,
                // user-resizable width (was a fixed 400).
                applyLeftPaneWidth();
                //mainGrid.ColumnDefinitions[1].Width = new GridLength(2);
                mainGrid.ColumnDefinitions[1].Width = GridLength.Star;
                buildDefaultDetailOnFirstWide();   // ★ perfb1 P-13: a no-op unless the page was deferred
                rightContent.IsVisible = true;
                paneDivider.IsVisible = true;
                // #247: restore/adjust the info-pane column while its overlay is open;
                // a wide-but-squeezed window closes the pane (honest degrade — the
                // surface is read-only, one tap re-opens it).
                updateInfoPaneWidth();
                // #225-M2: re-pin re-homed overlays back to their columns.
                SpixiContentPage.relayoutPinnedOverlays(true);
                relayoutAccountPane(true);    // ★ #1080 F7
            }

            pushPaneAvailable();   // #836: the shell forks Add contact / Add app on this

        }

        /* ★ #1080 F7: the Account pane across the breakpoint — its stage margin (the rail strip) follows the
         * window (SpixiContentPage.relayoutInsetOverlays) and the settings shell is told which layout it is in,
         * so a narrow window shows the full-window Account (its own rail) instead of a pane beside a strip of
         * whatever sits under it. Called on every size change on each side of the breakpoint; the shell's
         * setPaneMode handler is a no-op when the value does not change. */
        private static void relayoutAccountPane(bool wide)
        {
            foreach (SpixiContentPage page in SpixiContentPage.relayoutInsetOverlays(wide))
            {
                if (page is SettingsPage settings)
                {
                    settings.applyWindowWide(wide);
                }
            }
        }

        // #247: size (or close) the info-pane column against the current window +
        // left-pane widths. The conversation keeps >= detailMinWidth; the pane gets
        // min(infoPaneWidth, what's left) and closes below infoPaneMinWidth.
        private void updateInfoPaneWidth()
        {
            if (!infoPaneCol2Open)
            {
                return;
            }
            double avail = Width - mainGrid.ColumnDefinitions[0].Width.Value - detailMinWidth;
            if (avail >= infoPaneMinWidth)
            {
                setInfoColumnNow(Math.Min(infoPaneWidth, avail));   // ★ #1166 lever 7: stops a running column motion first
            }
            else
            {
                closeContactDetailsOverlays();   // collapses col 2 via onOverlayClosed
            }
        }

        /* ★ #1166 lever 7: the ONE way to set col 2 outside the motion — stops a running column animation first, so
         * the animation's next tick can never overwrite a collapse / a resize. MAUI's AbortAnimation runs the finish
         * callback with cancelled = true; that callback only releases the stage (it never writes the column). */
        private void setInfoColumnNow(double width)
        {
            try { this.AbortAnimation(InfoPaneAnim); } catch (Exception) { }
            mainGrid.ColumnDefinitions[2].Width = new GridLength(width);
        }

        private ColumnMotion infoPaneMotionMode()
        {
            return InfoPaneMotion == "push" ? ColumnMotion.Push : ColumnMotion.Width;
        }

        /* ★ #1166 lever 7: the col-2 pin decision, ONE copy — onOverlayPresented and the entry query
         * (overlayColumnMotion, asked by revealStage in the same main-thread turn, just before) read the same inputs,
         * so they cannot disagree. Loop fix A-3/B-3: col 0's Width.Value only under the wide guard. */
        private bool infoPaneFitsCol2(ContactDetails cd, out double paneW)
        {
            paneW = 0;
            bool wide = rightContent.IsVisible;
            double avail = wide ? (Width - mainGrid.ColumnDefinitions[0].Width.Value - detailMinWidth) : 0;
            // Re-check: the conversation may have closed or SWITCHED during the load —
            // col 2 is only for the open conversation's OWN info (#249).
            bool chatOpenIsTarget = SpixiContentPage.getOverlayPages()
                .Exists(p => p is SingleChatPage scp && scp.friend.walletAddress.ToString() == cd.friendAddressString());
            if (wide && chatOpenIsTarget && avail >= infoPaneMinWidth)
            {
                paneW = Math.Min(infoPaneWidth, avail);
                return true;
            }
            return false;
        }

        /** ★ #1176: is this chat-info page the desktop pane pinned to column 2 BESIDE the open conversation? (the state
         *  onOverlayPresented sets and onOverlayClosed / a col-1 present clears — UI thread). ContactDetails.showInChat
         *  keeps that pane open on "Show in chat". */
        public bool isInfoPaneBeside(ContactDetails cd)
        {
            return infoPaneCol2Open && ReferenceEquals(cd, infoPaneCol2Page);
        }

        /* ★ S16 #46 r3 (M1): the F3/F4 media gate's "beside" — the col-2 pane counts as beside the chat only while the right
         * column is SHOWN. A narrowed window (< 700, OnPageSizeChanged) hides rightContent and relays both pinned stages to
         * column 0, where the info pane covers the chat, but infoPaneCol2Open stays set on purpose (re-widening restores the
         * pane) — so isInfoPaneBeside alone would call a covering pane "beside". isInfoPaneBeside itself stays (showInChat). */
        public bool isInfoPaneBesideNow(ContactDetails cd)
        {
            return rightContent.IsVisible && isInfoPaneBeside(cd);
        }

        /* ★ #1166 lever 7: SpixiContentPage asks how the col-2 pane moves. Entering: only the pane that is about to be
         * pinned to col 2 (infoPaneCol2Pending + the same fit test onOverlayPresented runs). Leaving: only the pane that
         * owns the open column. Everything else = None (today's slide). */
        public override ColumnMotion overlayColumnMotion(SpixiContentPage overlay, bool entering, out double paneWidth)
        {
            paneWidth = 0;
#if WINDOWS || MACCATALYST
            if (!(overlay is ContactDetails cd) || !rightContent.IsVisible)
            {
                return ColumnMotion.None;
            }
            if (entering)
            {
                if (!infoPaneCol2Pending || !infoPaneFitsCol2(cd, out paneWidth))
                {
                    return ColumnMotion.None;
                }
                if (infoPaneSwapNoMotion)
                {
                    return ColumnMotion.None;   // ★ S9 A3 #1179 (a): a pane that follows a chat switch — no column animation
                }
                return infoPaneMotionMode();
            }
            if (!infoPaneCol2Open || !ReferenceEquals(cd, infoPaneCol2Page))
            {
                return ColumnMotion.None;
            }
            paneWidth = mainGrid.ColumnDefinitions[2].Width.Value;
            return paneWidth > 0 ? infoPaneMotionMode() : ColumnMotion.None;
#else
            /* ★ #1166 r1 (C-M2): lever 7 is DESKTOP only (WinUI · Mac Catalyst) — a wide Android / iOS tablet also shows
             * rightContent, and keeps today's slide (no col-2 width animation there). */
            return ColumnMotion.None;
#endif
        }

        /* ★ #1166 lever 7: the column half of the motion. `to` is the target width; Width animates from the column's
         * CURRENT width (a re-pin over an open column is then a fade only), Push holds the column and sets `to` once at
         * the end. The stage is released (fills its column again) at the end of an OPEN, cancelled or not. [P1]: one
         * `infopane <open|close> motion= ms=` at the start + the frame probe, one `infopane done …` at the end with the
         * real elapsed ms and the number of column writes (= WebView2 resizes) — dev-only, fixed words + integers. */
        private void animateInfoColumn(bool open, double to, ContactDetails pane)
        {
            ColumnMotion mode = infoPaneMotionMode();
            uint ms = open ? SpixiContentPage.slideInMs : SpixiContentPage.slideOutMs;
            Easing easing = open ? SpixiContentPage.slideInEasing : Easing.CubicIn;
            try { this.AbortAnimation(InfoPaneAnim); } catch (Exception) { }
            int run = ++infoPaneMotionRun;
            double from = mainGrid.ColumnDefinitions[2].Width.IsAbsolute ? mainGrid.ColumnDefinitions[2].Width.Value : 0;
            if (!open && mode == ColumnMotion.Push)
            {
                mainGrid.ColumnDefinitions[2].Width = new GridLength(0);   // push close: the column goes first, the pane travels out
            }
            long p1T0 = P1Perf.now();
            int writes = 0;
            bool settled = false;
            if (P1Perf.enabled)
            {
                P1Perf.line("infopane " + (open ? "open" : "close") + " motion=" + (mode == ColumnMotion.Push ? "push" : "width")
                    + " ms=" + ms + " col=" + (long)Math.Round(to)
                    + " from=" + (long)Math.Round(from)   // ★ #1194 probe: the column it shrinks from (a 360 pane clipped by lever 7?)
                    + " tiles=" + (pane != null ? pane.p1MediaTiles : -1) + " previews=" + (pane != null ? pane.p1MediaPreviews : -1)   // ★ #1194 probe — TEMPORARY
                    + " shown=" + (pane != null ? pane.p1MediaShown : -1) + " shownPreviews=" + (pane != null ? pane.p1MediaShownPreviews : -1));   // ★ #1194 (#46 r4 m3): what the shell draws in place (≤ 9)
                P1Perf.framesAfter(open ? "infopane" : "infopane-close");
            }
            Action<double> tick = mode == ColumnMotion.Width
                ? (Action<double>)(v => { writes++; mainGrid.ColumnDefinitions[2].Width = new GridLength(Math.Max(0, v)); })
                : (Action<double>)(v => { });
            this.Animate(InfoPaneAnim, tick, mode == ColumnMotion.Width ? from : 0, mode == ColumnMotion.Width ? to : 1, 16, ms,
                mode == ColumnMotion.Width ? easing : null,
                (v, cancelled) =>
                {
                    if (settled)
                    {
                        return;
                    }
                    settled = true;
                    try
                    {
                        if (!cancelled && run == infoPaneMotionRun)
                        {
                            if (open && mode == ColumnMotion.Push)
                            {
                                writes++;
                                mainGrid.ColumnDefinitions[2].Width = new GridLength(to);   // push open: the ONE widen, at the end
                            }
                            else if (mode == ColumnMotion.Width)
                            {
                                mainGrid.ColumnDefinitions[2].Width = new GridLength(to);   // land exactly on the target
                            }
                        }
                        if (open)
                        {
                            SpixiContentPage.releaseStageWidth(pane);
                        }
                        if (P1Perf.enabled)
                        {
                            P1Perf.line("infopane done " + (open ? "open" : "close") + " ms=" + P1Perf.msSince(p1T0)
                                + " writes=" + writes + " cancelled=" + (cancelled ? "1" : "0"));
                        }
                        if (open && !cancelled && run == infoPaneMotionRun)
                        {
                            updateInfoPaneWidth();   // a resize during the motion: re-fit against the window now
                        }
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("[INFOPANE] motion end failed: " + ex.GetType().Name);
                    }
                });
        }

        /* ★ #1166 lever 7: SpixiContentPage's exit hook — the column collapse on the exit clock beside the stage's own
         * fade (Width) or travel (Push). Only for the pane that owns col 2 (overlayColumnMotion answered for it). */
        public override void startOverlayColumnExit(SpixiContentPage overlay, ColumnMotion motion)
        {
            if (overlay is ContactDetails cd && ReferenceEquals(cd, infoPaneCol2Page) && motion != ColumnMotion.None)
            {
                // the pane is leaving: a window resize inside the 160 ms must not re-widen its column (updateInfoPaneWidth)
                infoPaneCol2Open = false;
                infoPaneCol2Page = null;
                animateInfoColumn(false, 0, cd);
            }
        }

        /* ————— D1 (#240): native left-pane divider ————————————————————————————
         * Pure presentation: resizes mainGrid column 0 between the two isolated
         * WebViews. No bridge, no page content, no signing paths touched. */

        private double clampLeftPaneWidth(double w)
        {
            if (double.IsNaN(w) || double.IsInfinity(w))
            {
                return leftPaneDefaultWidth;
            }
            double max = leftPaneMaxWidth;
            // #243: the raised max (624) must never starve the detail pane on a
            // just-wide-enough window (at 700px it would leave 76px) — reserve a
            // usable detail width; the ceiling grows with the window.
            if (Width > 0)
            {
                max = Math.Max(leftPaneMinWidth, Math.Min(max, Width - 320));
            }
            return Math.Clamp(w, leftPaneMinWidth, max);
        }

        private void applyLeftPaneWidth()
        {
            // Clamp the APPLIED width only — the user's chosen width (field +
            // preference) survives a temporary window shrink and comes back.
            mainGrid.ColumnDefinitions[0].Width = new GridLength(clampLeftPaneWidth(leftPaneWidth));
        }

        private void onPaneDividerPan(object? sender, PanUpdatedEventArgs e)
        {
            switch (e.StatusType)
            {
                case GestureStatus.Started:
                    panStartPaneWidth = leftPaneWidth;
                    paneDividerPanning = true;
                    Logging.info("[DIVIDER] pan started");   // ★ #980 (M2): did the grip receive the drag at all? (fixed words, no geometry)
#if WINDOWS || MACCATALYST
                    if (SpixiFlags.DividerHoverLine) { paneDividerLineState.dragStart(); applyPaneDividerLine(); }   // ★ fixb1 item 4
#endif
                    break;
                case GestureStatus.Running:
                    // Defensive: WinUI has been seen skipping Started — seed the
                    // anchor from the first Running tick instead of drifting.
                    if (!paneDividerPanning)
                    {
                        panStartPaneWidth = leftPaneWidth;
                        paneDividerPanning = true;
#if WINDOWS || MACCATALYST
                        if (SpixiFlags.DividerHoverLine) { paneDividerLineState.dragStart(); applyPaneDividerLine(); }   // ★ fixb1 item 4
#endif
                    }
                    leftPaneWidth = clampLeftPaneWidth(panStartPaneWidth + e.TotalX);
                    applyLeftPaneWidth();
                    updateInfoPaneWidth();   // #247: keep the conversation >= detailMinWidth
                    break;
                case GestureStatus.Completed:
                case GestureStatus.Canceled:
                    paneDividerPanning = false;
                    Preferences.Default.Set("leftPaneWidth", leftPaneWidth);
                    Logging.info("[DIVIDER] pan ended width=" + (int)leftPaneWidth);   // ★ #980 (M2)
#if MACCATALYST
                    if (!Spixi.SMacCursor.hovered) Spixi.SMacCursor.pop();   // a drag that ended off the grip never saw PointerExited
#endif
#if WINDOWS || MACCATALYST
                    if (SpixiFlags.DividerHoverLine) { paneDividerLineState.dragEnd(); applyPaneDividerLine(); }   // ★ fixb1 item 4
#endif
                    break;
            }
        }

#if WINDOWS || MACCATALYST
        /** ★ fixb1 item 4 (P51): the line shows only with the switch on, while the grip itself is shown, and while the state
         *  says hover or drag. Its colour is the accent of the theme active at each apply while it shows (light → brand-600
         *  #3050BD, dark → brand-400 #769DFF). */
        private void applyPaneDividerLine()
        {
            bool show = SpixiFlags.DividerHoverLine && paneDivider.IsVisible && paneDividerLineState.visible;
            if (show)   // ★ #46 r1 (O-C-6): every apply while shown — a theme flip during a hover or a drag takes the new accent
            {
                paneDividerLine.Color = Microsoft.Maui.Graphics.Color.FromArgb(ThemeManager.getResolvedAppearanceName() == "dark" ? "#769DFF" : "#3050BD");
            }
            paneDividerLine.IsVisible = show;
        }
#endif

        public void stop()
        {
            running = false;
            _singletonInstance = null;
            removeDetailContent(false);
            SpixiContentPage.dropSpareChat("stop");   // ★ Session P: delete-account / shutdown tear the spare down too
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            e.Cancel = true;

            if (onNavigatingGlobal(current_url))
            {
                e.Cancel = true;
                return;
            }

            if (current_url.Equals("ixian:bootDropped", StringComparison.Ordinal))
            {
                /* ★ S9 A-FLASH C1 (#1205, 🟡 NEW verb, no argument): home.html's boot cover finished its fade — Android draws
                 * the content view again (MainActivity.releaseBootHold; a no-op once released, and on every other platform). */
#if ANDROID
                global::Spixi.MainActivity.releaseBootHold("dropped");
#endif
                scheduleWalletPrePush(false);   // ★ S10 F6 (#1254): the wallet rows before the first Wallet tab visit
                /* ★ S11 F (#1262): the installed apps before the first Apps tab visit. ★ S11 A2 (#1263, R1-n2): AFTER the
                 * boot-hold release — the frame the user is waiting for goes first; the pre-push only schedules a timer. */
                scheduleAppsPrePush(false);
            }
            else if (current_url.Equals("ixian:onload", StringComparison.Ordinal))
            {
                onLoaded();
            }
            else if (current_url.Equals("ixian:updateHelp", StringComparison.Ordinal))
            {
                /* ★ S11 A2 (#1263, R1-M2, 🟡 NEW verb, no argument, cap `updateHelp`): the update card's "How to update".
                 * The URL is C#'s own compile-time constant (Config.updateHelpUrl) — the ixian:about / ixian:guide
                 * grammar — so no URL crosses the bridge and HomePage has NO openLink sink (the S11 A third branch is
                 * deleted: the sink stays at SettingsPage + SingleChatPage). Tips 1–4 will follow the same pattern. */
                Utils.openExternal(Config.updateHelpUrl);   // the one external-open gate (Spixi/Utils/Utils.cs)
            }
            else if (current_url.StartsWith("ixian:hintHelp:", StringComparison.Ordinal))
            {
                /* ★ S12 A (#1267, 🟡 NEW verb, cap `hintHelp`): a hint card's web "Learn more". The id picks one of C#'s
                 * compile-time URLs (S11HintRules.helpUrlFor, exact Ordinal match); anything else is dropped. Nothing is
                 * logged. Placed above `ixian:hint:` for clarity — StartsWith("ixian:hint:") does NOT match "ixian:hintHelp:"
                 * (the colon), so neither branch can see the other's verb. */
                string? u = S11HintRules.helpUrlFor(current_url.Substring("ixian:hintHelp:".Length));
                if (u != null)
                {
                    Utils.openExternal(u);   // the one external-open gate (Spixi/Utils/Utils.cs)
                }
            }
            else if (S17Rules.isDoneVerb(current_url))
            {
                /* ★ S17 (#1338, 🟡 NEW verb, P26): the What's new card closed (any path) — store seen = this version. No
                 * argument travels; the version is C#'s own. Ignored with the flag OFF. */
                markWhatsNewSeen();
            }
            else if (V1AMRules.parseWordTipVerb(current_url, out string wordAction, out string wordId))
            {
                /* ★ V1A-M M2 (P31): `ixian:hint:<shown|done>:<word id>` — a word tip (S11HintRules.WordIds), taken HERE before the
                 * S11 branch below (which therefore never sees a word id). `done` → the S11 done list; `shown` is dropped
                 * ALWAYS (a word tip never moves lastShown, the weekly tip rotation); with SpixiFlags.V1Hints OFF everything is
                 * dropped. The grammar is the S11 one (parseVerb: fixed action pair, whitelisted id); nothing is logged. */
                if (V1AMRules.wordTipMarksDone(SpixiFlags.V1Hints, wordAction))
                {
                    SHints.markDone(wordId);
                }
            }
            else if (current_url.StartsWith("ixian:hint:", StringComparison.Ordinal))
            {
                /* ★ S11 A (#1262, 🟡 NEW verb): `ixian:hint:<shown|done>:<tip id>` from the Chats-list hint card. The action
                 * and the id are validated against fixed sets (S11HintRules.parseVerb) BEFORE anything is written; a refused
                 * verb is dropped silently — the raw input is never logged. SHints stores the counters (local-only file). */
                if (S11HintRules.parseVerb(current_url.Substring("ixian:hint:".Length), out string hintAction, out string hintId))
                {
                    if (hintAction == S11HintRules.ActionShown)
                    {
                        SHints.markShown(SHints.nowMs());
                    }
                    else
                    {
                        SHints.markDone(hintId);
                    }
                }
            }
            else if (current_url.Equals("ixian:wallet", StringComparison.Ordinal))
            {
                // Deprecated
            }
            else if (current_url.Equals("ixian:quickscan", StringComparison.Ordinal))
            {
                quickScan();
                e.Cancel = true;
                return;
            }
            // ★ W5/W6 (#523) — money-compose verbs. StartsWith + trailing colon (the
            // #216 house rule) — placed ABOVE the legacy Contains() branches so a
            // crafted payload embedding their literals cannot hijack a money verb (#393).
            // SPayments owns confirm/auth/sign; nothing money-shaped is parsed here.
            else if (current_url.StartsWith("ixian:signSend:", StringComparison.Ordinal))
            {
                SPayments.handleSignSend(this, current_url.Substring("ixian:signSend:".Length));
            }
            else if (current_url.StartsWith("ixian:feeQuery:", StringComparison.Ordinal))
            {
                SPayments.handleFeeQuery(this, current_url.Substring("ixian:feeQuery:".Length));
            }
            else if (current_url.Equals("ixian:sendScan", StringComparison.Ordinal))
            {
                // #523: scan FROM the send compose — the result must land back in the
                // compose (quickScanResult), never in the legacy send-page route (deleted, ★★ L1 #640).
                quickScanForSend();
            }
            // ★ Batch A (#539–#541): the chats-list DESTRUCTIVE verbs, address-scoped.
            // StartsWith + Ordinal + a trailing colon, ABOVE the legacy Contains() branches
            // (the #216/#393 rule — a crafted payload must not hijack a destructive verb).
            // Bodies live in SContacts and are the SAME ones ContactDetails runs.
            else if (current_url.StartsWith("ixian:removehistory:", StringComparison.Ordinal))
            {
                onRemoveHistoryFor(current_url.Substring("ixian:removehistory:".Length));
            }
            else if (current_url.StartsWith("ixian:removecontact:", StringComparison.Ordinal))
            {
                onRemoveContactFor(current_url.Substring("ixian:removecontact:".Length));
            }
            else if (current_url.StartsWith("ixian:sharedGroups:", StringComparison.Ordinal))
            {
                onSharedGroupsFor(current_url.Substring("ixian:sharedGroups:".Length));
            }
            /* ★ Session I — the L14 cover handshake's return leg. home.html sends this at the
             * second rAF after the directory takeover mounted (= on glass). No payload,
             * nothing parsed, nothing echoed. Releases the Account pop SettingsPage deferred
             * on `ixian:handoff`; a no-op when nothing waits. The [PAINTDIAG] handler that
             * stood here (cover/backsend stamps) is retired with its set — it measured the
             * flash this closes (#731). */
            else if (current_url.Equals("ixian:coverpainted", StringComparison.Ordinal))
            {
                SpixiContentPage.coverPainted();
                e.Cancel = true;
                return;
            }
            // ★ L13 (#676): LEAVE A ROOM from the chats-row delete flow — the per-address
            // twin of ContactDetails' page-scoped `ixian:leave`. Same StartsWith + Ordinal
            // + trailing-colon shape as the four verbs above (#216/#393), and placed with
            // them, ABOVE the legacy Contains() branches.
            // ⚠ The colon is what keeps this verb and ContactDetails' `ixian:leave` apart.
            else if (current_url.StartsWith("ixian:leavegroup:", StringComparison.Ordinal))
            {
                onLeaveGroupFor(current_url.Substring("ixian:leavegroup:".Length));
            }
            // ★ #46 r2 NIT-4: ANCHORED, like the ScanPage copy. This branch is dead today —
            // only scan.html emits the verb and ScanPage owns that WebView — but a second
            // copy of a dispatch is a copy that drifts (the #658 lesson), and this one held
            // the exact shape the ScanPage fix removed: Contains() matched the literal
            // ANYWHERE in the URL, and Split(…)[1] then took the segment before the SECOND
            // occurrence, so a QR encoding its own `ixian:qrresult:` prefix truncated its
            // payload at a point the scanner chose. Everything after the FIRST prefix is the
            // payload; a URL that is only the prefix yields "" (as it did — Contains
            // guaranteed one occurrence, so split[1] never threw). Otherwise unchanged.
            else if (current_url.StartsWith("ixian:qrresult:", StringComparison.Ordinal))
            {
                processQRResult(current_url.Substring("ixian:qrresult:".Length));
                e.Cancel = true;
                return;
            }
            else if (current_url.Contains("ixian:filter:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:filter:" }, StringSplitOptions.None);
                string result = split[1];
                filterTransactions(result);
                e.Cancel = true;
                return;
            }
            else if (current_url.Contains("ixian:balance:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:balance:" }, StringSplitOptions.None);
                if (split.Length > 1)
                {
                    hideBalance = split[1] == "hide";
                }
                Preferences.Default.Set("hidebalance", hideBalance);
                // #288 (Opus #46 review of #284–#287) — MAJOR: the flag was persisted and
                // pushed to NOBODY. On desktop the tx detail is a LIVE overlay pinned to
                // col 1 BESIDE the wallet list (#263, onTransaction), so toggling the eye
                // masked the list while the pane kept rendering amount / fiat / fee /
                // counterparty and the FULL base58 address + copy button, indefinitely.
                // #285 closed hide-THEN-open; this closes open-THEN-hide. Idempotent by
                // construction: the shell's setHideBalance early-returns on an unchanged
                // value, so a redundant push cannot clobber a deliberate per-view reveal.
                foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
                {
                    if (p is WalletSentPage)
                    {
                        Utils.sendUiCommand(p, "setHideBalance", hideBalance.ToString());
                    }
                }
                e.Cancel = true;
                return;
            }
            /* ★ Session N (legacy purge): the `ixian:newchat` branch (→ newChat() → the
             * legacy WalletRecipientPage picker) is DELETED. No shipping shell emits the
             * verb — the home shell starts chats through the in-shell contacts picker
             * (`openContacts('start')`). Reversal: git restore WalletRecipientPage.* +
             * Raw/html/wallet_recipient.html + this branch + newChat(). */
            else if (current_url.Equals("ixian:groupreset", StringComparison.Ordinal))
            {
                // #265 (Opus MAJOR-3): the in-shell group SETUP opened — drop any
                // abandoned temp photo from a previous, cancelled attempt so it can
                // never be promoted onto this group (and shipped to its members).
                // Mirrors the delete-on-load the legacy picker had (deleted, Session N).
                clearGroupAvatarTemp();
            }
            else if (current_url.Equals("ixian:groupavatar", StringComparison.Ordinal))
            {
                // #265 (Damir ⑤): the IN-SHELL group setup's avatar picker. Writes the
                // SAME temp file HandlePickSucceeded promotes onto the new group
                // (groupAvatarTempPath) — one convention, no new filesystem surface
                // (C# names the path; the WebView never does).
#pragma warning disable CS4014
                onGroupAvatarAsync();
#pragma warning restore CS4014
            }
            else if (current_url.StartsWith("ixian:creategroup:", StringComparison.Ordinal))
            {
                // #265 (Damir ⑤): create the group from the REDESIGNED in-shell flow
                // (contacts picker multi-select → setup sheet). Payload mirrors the
                // `ixian:select:` grammar of the (deleted) legacy picker 1:1 —
                //   ixian:creategroup:<'1'|'0' blind><name>:|<addr>|<addr>…
                // — and feeds the SAME HandlePickSucceeded core (GroupChat.CreateGroup
                // + avatar promotion + createGroup message). No money picker involved.
                string payload = current_url.Substring("ixian:creategroup:".Length);
                string[] parts = payload.Split(new string[] { ":|" }, StringSplitOptions.None);
                if (parts.Length > 1 && parts[0].Length > 1)
                {
                    bool blindMode = parts[0][0] == '1';
                    string groupName = parts[0].Substring(1);
                    List<ExtendedAddress> addresses = new();
                    foreach (string a in parts[1].Split('|'))
                    {
                        if (string.IsNullOrWhiteSpace(a))
                        {
                            continue;
                        }
                        try { addresses.Add(new ExtendedAddress(a)); }
                        catch (Exception ex) { Logging.error("creategroup: bad address: " + ex.GetType().Name); }   // sweep G-3: no ex — the ctor formats the base58 into its message
                    }
                    if (addresses.Count > 1)
                    {
                        HandlePickSucceeded(this, addresses, groupName, blindMode, false);   // in-shell: nothing to pop
                    }
                    else
                    {
                        Logging.error("creategroup: fewer than 2 valid members.");
                    }
                }
            }
            else if (current_url.Equals("ixian:newcontact", StringComparison.Ordinal))
            {
                // Batch C (#256 M8): WIDE → the add-contact form pins to the detail
                // column (the #247 pinned-overlay machinery; presentation-only routing,
                // the page's own verbs/contract untouched). Narrow keeps the full
                // takeover. The shared "formpane" tag makes newcontact ↔ newapp
                // replace each other seamlessly (same-tag swap, like "chat").
                closeContactDetailsOverlays();   // loop B-MINOR-1: the form takes the detail region — no col-1 stacking
                // ★ Session K (#766, Damir: "everything should open as soon as possible without any delay
                // unless it's unavoidable"): a FORM page pushes nothing after onload (ContactNewPage.onLoad
                // only pushes setAddress when constructed WITH an address, and this site never is), so the
                // 120 ms revealDelayMs was pure waiting — measured 126–185 → 252–332 on AppNewPage.
                pushPageLoaded(new ContactNewPage(), 4000, "formpane", rightContent.IsVisible ? 1 : -1, revealDelayMs: 0);   // load-then-move (N3)
            }
            else if (current_url.Equals("ixian:newapp", StringComparison.Ordinal))
            {
                // Batch C (#256 M7): same routing as newcontact above.
                closeContactDetailsOverlays();   // loop B-MINOR-1 (symmetry)
                pushPageLoaded(new AppNewPage(), 4000, "formpane", rightContent.IsVisible ? 1 : -1, revealDelayMs: 0);   // load-then-move (N3, round 2) · ★ Session K #766: no data after onload → no hold (walk K P3: 0 dropped frames, the 120 ms was the "stutter")
            }
            /* ★★ Session T — ADD CONTACT WITHOUT A PAGE (Damir, twice: "it still stutters").
             * `ixian:newcontact` above pushes ContactNewPage, which boots its OWN WebView —
             * the cold Chromium boot #803 measured at 130–230 ms on the main thread, and the
             * same mechanism #804 removed for the three Account rows by hosting them in the
             * shell that was already open. The contacts takeover lives in THIS WebView, so
             * the add screen now mounts there and these three verbs answer it. The page and
             * its verbs stay — the scan hand-off below still constructs it, and nothing that
             * pushes ContactNewPage today has changed.
             *
             * ★ ONE TRUTH: both hosts call the SAME core on ContactNewPage, so the standalone
             * page and the in-shell screen can never disagree about what a request does.
             * ⚠ The rejection is DATA here, not a native alert. The standalone page answers a
             * rejection by alerting and popping; an in-shell screen has no page to pop and
             * cannot see an alert, which is why `contact_new.html` arms a 6-SECOND timer and
             * then GUESSES ("If nothing happened, that address may already be a contact or
             * invalid"). That wedge was logged as an owed BE fix; this is it. */
            else if (current_url.StartsWith("ixian:checkAddress:", StringComparison.Ordinal))
            {
                ContactNewPage.answerCheckAddress(this, current_url.Substring("ixian:checkAddress:".Length));
            }
            else if (current_url.StartsWith("ixian:request:", StringComparison.Ordinal))
            {
                /* ⚠ StartsWith + Ordinal, and it is NOT `Contains` — the #268 FIX-4 lesson.
                 * This page carries many data-carrying verbs, and a Contains() match could
                 * hijack any payload that ever embedded the literal substring. Checked
                 * against every sibling: `ixian:sendrequest:` (money), `ixian:acceptRequest:`
                 * and `ixian:declineRequest:` are all distinct prefixes under StartsWith. */
                onShellContactRequest(current_url.Substring("ixian:request:".Length));
            }
            /* ★★ Session T — ADD APP WITHOUT A PAGE, the same move as add-contact above.
             * `ixian:newapp` pushes AppNewPage and pays the cold WebView boot its own
             * [CDPERF] instrument was added to measure (Session K #757 ②, Damir: "the
             * Add-app screen stutters on open"). The apps tab lives in THIS WebView.
             * ★ Both forward to AppNewPage's own cores, so the standalone page and the
             * in-shell screen cannot drift. The page and its verbs are untouched.
             * ⚠ `ixian:fetch:` reaches the network (MiniAppManager.fetch → extractAppInfo).
             * That is the SAME user-initiated fetch this app already performs, on the same
             * code, moved to a different host — a RELOCATION, logged in
             * docs/security-handover-gate.md, not a new capability. Nothing here renders
             * remote content: the result is handed to AppDetailsPage exactly as before. */
            else if (current_url.StartsWith("ixian:fetch:", StringComparison.Ordinal))
            {
                onShellFetchApp(current_url.Substring("ixian:fetch:".Length));
            }
            else if (current_url.Equals("ixian:selectAppFile", StringComparison.Ordinal))
            {
                onShellSelectAppFile();
            }
            else if (current_url.Equals("ixian:appscan", StringComparison.Ordinal))
            {
                /* A distinct verb, for the same reason as `ixian:contactscan`: this page's
                 * processQRResult reads a non-payment QR as a CONTACT address, so an app
                 * link scanned from the shell's add-app screen would be routed into the
                 * add-contact flow. The flag sends it back to the screen that asked. */
                appScanToShell = true;
                quickScan();
                e.Cancel = true;
                return;
            }
            else if (current_url.Equals("ixian:contactscan", StringComparison.Ordinal))
            {
                /* A distinct verb from `ixian:quickscan` ON PURPOSE: processQRResult answers a
                 * NON-payment QR by constructing a ContactNewPage and pushing it (:1774), which
                 * is the very boot this batch removes. The flag tells it to hand the address to
                 * the open shell screen instead. */
                contactScanToShell = true;
                quickScan();
                e.Cancel = true;
                return;
            }
            else if (current_url.StartsWith("ixian:sendrequest:", StringComparison.Ordinal))
            {
                // Q2-⑥ (#268, W8 LANDED): the Receive takeover's "request from a
                // contact" strip. Lifted from the legacy receive page (parse +
                // validate + onRequest; WalletReceivePage, deleted with ★★ L1 #640) —
                // the sanctioned "same page, new
                // host" pattern, minus its popPageAsync (this page must NOT pop).
                // ★ A REQUEST is a chat message (requestFunds), not a payment —
                // nothing is signed here (SECURITY.md).
                //
                // DELIBERATE DEVIATION from the verbatim lift (#268 audit, FIX 4):
                // legacy used Contains(). That was safe only on the legacy receive page,
                // which carries no other data-carrying verbs. On HomePage this
                // branch sits AHEAD of ixian:chat:/details:/chatinfo:/txdetails:/
                // startApp:/appDetails:/uninstall:/acceptRequest: …, so a Contains()
                // match could hijack any payload that ever embedded the literal
                // substring into the money-adjacent handler. Every verb added since
                // #216 uses StartsWith(..., Ordinal); this one now does too. The
                // handler's payload grammar (Split on the prefix, then the legacy
                // '|'-separated addr:amount list) is UNCHANGED.
                onSendRequest(current_url);
            }
            else if (current_url.Equals("ixian:avatar", StringComparison.Ordinal))
            {
                //onChangeAvatarAsync(sender, e);
            }
            else if (current_url.Equals("ixian:settings", StringComparison.Ordinal))
            {
                onSettings(sender, e);
            }
            /* ★ Session N (legacy purge): the bare `ixian:lock` branch that pushed the
             * legacy SetLockPage is DELETED with that page. It matched the bare verb
             * with .Equals; the redesigned Account hub sends `ixian:lock:on|off`, which
             * SettingsPage handles (StartsWith), and no shipping shell has ever emitted
             * the bare verb — the branch was unreachable. Reversal: git restore
             * Pages/Settings/SetLockPage.* + Raw/html/settings_lock.html + this branch. */
            else if (current_url.Equals("ixian:activity", StringComparison.Ordinal))
            {
                // TODO show wallet activity screen
            }
            else if (current_url.Equals("ixian:about", StringComparison.Ordinal))
            {
                Utils.openExternal(Config.aboutUrl);   // the one external-open gate (Spixi/Utils/Utils.cs)
            }
            else if (current_url.Equals("ixian:guide", StringComparison.Ordinal))
            {
                Utils.openExternal(Config.guideUrl);   // the one external-open gate (Spixi/Utils/Utils.cs)
            }
            else if (current_url.Equals("ixian:backup", StringComparison.Ordinal))
            {
                // ★ H-3 (#1245): "Back up now" on the nudge fires this verb — the reminder is stamped at THAT moment
                // (only when the nudge was pushed this session; the push-time stamp below still covers "Not now").
                if (System.Threading.Interlocked.Exchange(ref backupNudgeOpen, 0) == 1)
                {
                    Preferences.Default.Set("backupReminderTimestamp", Clock.getTimestamp().ToString());
                }
                pushPageLoaded(new BackupPage());   // load-then-move (N3, round 2)
            }
            else if (current_url.Equals("ixian:encpass", StringComparison.Ordinal))
            {
                pushPageLoaded(new EncryptionPassword());   // load-then-move (N3, round 2)
            }
            else if (current_url.Contains("ixian:chat:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:chat:" }, StringSplitOptions.None);
                string id = split[1];
                onChat(new Address(id), e);
            }
            else if (current_url.Contains("ixian:details:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:details:" }, StringSplitOptions.None);
                string id = split[1];
                // TODO: handle exceptions

                Friend? friend = FriendList.getFriend(new Address(id));

                if (friend == null)
                {
                    e.Cancel = true;
                    return;
                }

                // #247/#248: contacts DIRECTORY entry → context 'contact' ("Contact
                // details" + Message). wide = pane, narrow = takeover.
                openContactDetails(friend, false, false);
            }
            else if (current_url.StartsWith("ixian:mutechat:", StringComparison.Ordinal))
            {
                /* ★ MUTE-UX (2026-08-22, Damir): mute straight from the chat list — the
                 * long-press menu and the swipe action. The shell has been able to render
                 * both since #67; `capabilities.mute` was false only because there was no
                 * verb behind it, and `onPersist` has carried a comment reserving this exact
                 * slot ever since.
                 *
                 * Payload is `<address>:on|off`. The address is peer-supplied through the
                 * shell, so it is parsed defensively — a malformed one must never throw
                 * inside onNavigating (the A-4 rule).
                 *
                 * Groups and bots keep the SYNCED botInfo mute (and its bot action); a 1:1
                 * uses the local device preference. ContactDetails already routes on exactly
                 * that distinction, so the two entry points cannot disagree. */
                string muteAddr = "";
                Friend? mf = null;
                try
                {
                    string payload = current_url.Substring("ixian:mutechat:".Length);
                    int sep = payload.LastIndexOf(':');
                    if (sep > 0)
                    {
                        muteAddr = payload.Substring(0, sep);
                        /* ⚠ AUDIT MINOR: `Equals("on")` meant ANY unexpected trailing character
                         * — a slash, a fragment, whitespace, a case flip added by a WebView —
                         * silently turned a MUTE request into an UNMUTE, and the echo below then
                         * confirmed it, so the toggle looked like it refused to stick with
                         * nothing in the log. Trimmed and case-insensitive, and an unrecognised
                         * token is REPORTED rather than quietly read as "off". */
                        string verb = payload.Substring(sep + 1).Trim();
                        bool mute = verb.Equals("on", StringComparison.OrdinalIgnoreCase);
                        if (!mute && !verb.Equals("off", StringComparison.OrdinalIgnoreCase))
                        {
                            Logging.warn("ixian:mutechat: unrecognised state (len=" + verb.Length + ") — treating as unmute");   // ★ S16 (#1320 F8): the length, never the token
                        }
                        mf = FriendList.getFriend(new Address(muteAddr));
                        if (mf != null)
                        {
                            if (mf.metaData != null && mf.metaData.botInfo != null)
                            {
                                mf.metaData.botInfo.sendNotification = !mute;
                                mf.saveMetaData();
                                StreamProcessor.sendBotAction(mf, SpixiBotActionCode.enableNotifications, new byte[1] { (byte)(mute ? 0 : 1) }, 0, true);
                            }
                            else
                            {
                                /* ⚠ AUDIT MINOR: write the CANONICAL address, not the token off
                                 * the URL. Every READ uses friend.walletAddress.ToString(), so
                                 * keying the write on the raw token means writing key A and
                                 * reading key B the moment the two ever diverge — the mute would
                                 * silently never take and the echo would snap the row back. */
                                SNotificationPrefs.setContactMuted(mf.walletAddress.ToString(), mute);
                            }
                        }
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("ixian:mutechat failed: " + ex.GetType().Name);   // sweep G-3: no ex — new Address(muteAddr) formats the token into its message
                }
                /* ⚠ AUDIT MINOR: the echo is OUTSIDE the try and outside every guard. Inside,
                 * it was skipped on exactly the paths it exists for — a malformed payload, an
                 * unknown address, a throw — leaving the shell rendering an optimistic mute
                 * that was never stored. It now reports the STORED truth in every outcome,
                 * including "nothing was stored". */
                try
                {
                    if (!string.IsNullOrEmpty(muteAddr))
                    {
                        Utils.sendUiCommand(this, "setChatMuted", muteAddr,
                            (mf != null && SNotificationPrefs.isChatMuted(mf)) ? "1" : "0");
                    }
                }
                catch (Exception ex2)
                {
                    Logging.error("ixian:mutechat echo failed: " + ex2.GetType().Name);
                }
            }
            /* ★ CH4 (Session AD): FAVORITES — the row-menu toggle, persisted as an app
             * preference (SChatPrefs; Ixian-Core has no field). Payload `<address>:on|off`,
             * the exact mutechat grammar above, parsed the same defensive way, and the
             * ECHO reports the STORED truth in every outcome so an optimistic row cannot
             * keep lying after a write that did not take. */
            else if (current_url.StartsWith("ixian:favchat:", StringComparison.Ordinal))
            {
                string favAddr = "";
                Friend? ff = null;
                try
                {
                    string payload = current_url.Substring("ixian:favchat:".Length);
                    int sep = payload.LastIndexOf(':');
                    if (sep > 0)
                    {
                        favAddr = payload.Substring(0, sep);
                        string verb = payload.Substring(sep + 1).Trim();
                        bool fav = verb.Equals("on", StringComparison.OrdinalIgnoreCase);
                        if (!fav && !verb.Equals("off", StringComparison.OrdinalIgnoreCase))
                        {
                            Logging.warn("ixian:favchat: unrecognised state token — treating as off");   // never the URL token itself (O-25: a wire value can forge log lines)
                        }
                        ff = FriendList.getFriend(new Address(favAddr));
                        if (ff != null)
                        {
                            // the CANONICAL address, never the URL token (the mutechat rule)
                            SChatPrefs.setFavorite(ff.walletAddress.ToString(), fav);
                        }
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("ixian:favchat failed: " + ex.GetType().Name);   // no ex — new Address(favAddr) formats the token into its message
                }
                try
                {
                    if (!string.IsNullOrEmpty(favAddr))
                    {
                        Utils.sendUiCommand(this, "setChatFavorite", favAddr,
                            (ff != null && SChatPrefs.isFavorite(ff.walletAddress.ToString())) ? "1" : "0");
                    }
                }
                catch (Exception ex2)
                {
                    Logging.error("ixian:favchat echo failed: " + ex2.GetType().Name);
                }
            }
            else if (current_url.StartsWith("ixian:chatinfo:", StringComparison.Ordinal))
            {
                // #248 (Damir F5 items 1/5): chats row-menu entry → context 'chat'
                // ("Chat info"/"Group info", no Message action) — same pane routing.
                /* ★ HANDOVER SWEEP A-6: ANCHORED, and the address is fenced.
                 * This was the one verb added since #216 that still dispatched with
                 * Contains() + Split[1]: it matched the literal ANYWHERE in the URL and
                 * then cut the payload at it, so a payload that merely embedded the
                 * literal chose where it was cut and which branch answered it. StartsWith
                 * + Substring is the shape ScanPage moved to (ScanPage.xaml.cs, the
                 * ixian:qrresult: branch) and the shape ixian:mutechat: above already uses.
                 * A URL that IS the prefix now yields an empty payload, which the address
                 * parse refuses inside the fence (the A-5 class — the ctor threw here). */
                try
                {
                    string id = current_url.Substring("ixian:chatinfo:".Length);
                    Friend? friend = FriendList.getFriend(new Address(id));
                    if (friend == null)
                    {
                        e.Cancel = true;
                        return;
                    }
                    openContactDetails(friend, false, true);
                }
                catch (Exception ex)
                {
                    Logging.error("ixian:chatinfo failed (malformed payload or address): " + ex.GetType().Name);
                }
            }
            else if (current_url.Contains("ixian:txdetails:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:txdetails:" }, StringSplitOptions.None);
                string id = split[1];
                byte[] b_txid = Transaction.txIdLegacyToV8(id);

                onTransaction(b_txid, e);
            }
            else if (current_url.Contains("ixian:tab:"))
            {
                currentTab = current_url.Split(new string[] { "ixian:tab:" }, StringSplitOptions.None)[1];
                if (P1Perf.enabled)
                {
                    // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: the id only when it is tab0–tab9.
                    string p1Tab = System.Text.RegularExpressions.Regex.IsMatch(currentTab, "^tab[0-9]\\z") ? currentTab : "other";
                    P1Perf.line("tab " + p1Tab + " recv");
                    P1Perf.framesAfter("tab-" + p1Tab);
                }
                if (suppressNextTabOverlayExit && currentTab == "tab1")
                {
                    // #285: this is the reloaded shell's own boot-time tab1 echo
                    // (Fix #8), not a user tab switch — skip the exit sweep ONCE.
                    // #288 review: keyed on tab1, because a REAL tab tap inside the reload
                    // window used to EAT the flag — and then the boot echo, arriving with
                    // the flag already clear, ran the sweep and tore down the very Account
                    // pane this exists to protect. reloadShell's belt also clears it
                    // unconditionally, so a shell that never boots cannot latch it into the
                    // next genuine switch (which would silently skip the Account pane's
                    // save-if-dirty exit and drop a held nickname / avatar / lock edit).
                    suppressNextTabOverlayExit = false;
                }
                else
                {
                    // Unit 2 (#240): switching home tab closes an open Account pane —
                    // routed THROUGH the shell so held edits are saved (never a silent
                    // teardown around a dirty nickname/avatar/lock).
                    requestSettingsOverlayExit();
                    // #247: the chat-info pane belongs to the chats context — leaving it
                    // closes the pane (direct close is safe: its edits commit per-action).
                    closeContactDetailsOverlays();
                    closeFormPaneOverlays();   // Batch C: add-contact/add-app pane too
                    /* ★★ #897: …and by that same rule the CONVERSATION belongs to the chats
                     * tab. Leaving it closes the conversation, so nothing that belongs to
                     * another tab sits pinned under this one's detail column — which is what
                     * let the wallet's tx detail flash someone's chat while it staged.
                     * NOT on tab1: a tap on the tab you are already standing on, and
                     * home.html's Fix #8 boot echo, both arrive here as ixian:tab:tab1.
                     * Wide-only — the helper carries that belt itself. */
                    if (currentTab != "tab1")
                    {
                        closeChatOverlays();
                    }
                    /* #902: listed after the conversation only so the two read in stacking
                     * order (a chat's own "Details" puts the tx detail OVER the conversation).
                     * ⚠ The order is NOT load-bearing, and the first cut of this comment said it
                     * was: both closes run in this one UI turn, and closeOverlay's hide is
                     * synchronous up to its first await, so no frame commits between them. */
                    closeTxDetailOverlays();   // #263: the tx detail belongs to the wallet tab
                }
                // ★ AND-7b (#407): the surface under the status bar changed with the tab,
                // and NOTHING navigates on a tab switch — so nothing else repaints it.
                repaintOwnSystemBars();
                if (currentTab == "tab2")
                {
                    probeFirstWalletVisit();   // ★ S10 F6 — TEMPORARY [P1]
                    // ★ #1132 lever 2: force ONLY when this document has never been fed; otherwise the dirty gate decides
                    raiseTxDirtyIfRowsStale();
                    loadTransactions(!txPushedToShell);
                }
                else if (currentTab == "tab3")
                {
                    // PERF: force ONLY when this document has never been fed (see
                    // appsPushedToShell). Otherwise the shouldRefreshApps gate decides —
                    // an install / uninstall / icon change still re-pushes, an unchanged
                    // list costs nothing and the WebView keeps its decoded icons.
                    // ★ S11 F (#1262): the latch is read under appsPushLock now (a running pre-push).
                    enterAppsTab();
                }
            }
            else if (current_url.Equals("ixian:downloads", StringComparison.Ordinal))
            {
                // #264 (S8): dead legacy branch (no shell emits ixian:downloads at
                // HomePage — the live entry is the Account hub → SettingsPage), but
                // aligned to the overlay presenter so DownloadsPage.onBack's
                // popPageAsync (no longer PopModalAsync) works from EVERY presenter.
                pushPageLoaded(DownloadsPage.create());   // ★ S9 A3 #1173 (8): the same presentation as every Downloads entry
            }
            else if (current_url.Equals("ixian:contributors", StringComparison.Ordinal))
            {
                Navigation.PushModalAsync(new ContributorsPage());
            }
            else if (current_url.Equals("ixian:share", StringComparison.Ordinal))
            {
#if MACCATALYST
                if (MacShareFlags.NoItemsHandler) { _ = Spixi.SFileOperations.shareText(IxianHandler.getWalletStorage().getPrimaryAddress().ToString()); return; }
#endif
                Share.RequestAsync(new ShareTextRequest { Text = IxianHandler.getWalletStorage().getPrimaryAddress().ToString(), });
            }
            else if (current_url.Contains("ixian:rating:"))
            {
                string result = current_url.Split(new string[] { "ixian:rating:" }, StringSplitOptions.None)[1];
                string? action_url = null;
                bool mailAction = false;   // "no" opens a mail composer, not a web page

                if (result.Equals("yes", StringComparison.Ordinal))
                {
                    if (DeviceInfo.Platform == DevicePlatform.Android)
                    {
                        action_url = Config.ratingAndroidUrl;
                    }
                    else if (DeviceInfo.Platform == DevicePlatform.iOS)
                    {
                        action_url = Config.ratingiOSUrl;
                    }
                }
                else if (result.Equals("no", StringComparison.Ordinal))
                {
                    action_url = Config.supportEmailUrl;
                    mailAction = true;
                }

                if (action_url != null)
                {
                    Preferences.Default.Set("rating_action", "done");
                    /* ★ THE ONE EXTERNAL-OPEN GATE (Spixi/Utils/Utils.cs). `action_url` is one
                     * of three compile-time constants set in the branch above and never
                     * anything else, so the kind is known at the call: "yes" opens a store
                     * page (Web), "no" opens the support mail composer (MailCompose).
                     * Config.supportEmailUrl is a mailto:, which the Web kind refuses on
                     * purpose, so the kind is named rather than defaulted.
                     * ⚠ WHAT THE GATE ADDS HERE, AND IT IS NOT #797. `new Uri(...)` and the
                     * hand-off both ran UNFENCED, so a malformed value threw out of this
                     * handler. The navigation was still cancelled: `e.Cancel = true` is the
                     * SECOND STATEMENT of onNavigating, above every branch, so no ixian: URL
                     * could load. What the throw DID do, read at the caller rather than
                     * guessed from this file: both platform hosts in this repository CATCH
                     * it. Android wraps the dispatch — SpixiWebViewClient.ShouldOverrideUrlLoading
                     * try/catches `SendNavigating`, logs, then reads `args.Cancel`, so the
                     * navigation stays cancelled. iOS wraps `base.DecidePolicy`, which is the
                     * call that raises MAUI's Navigating event, and fails closed with
                     * `decide(Cancel)`. So the process does NOT go down. What is lost is the
                     * REST of this handler — every statement after the throw is abandoned —
                     * and, on iOS, that catch logs the exception object IN FULL into
                     * ixian.log, a file DevPage renders and shares to the OS share sheet in
                     * one tap. The gate returns false instead of throwing, so nothing about
                     * the offending value reaches that line.
                     * ⚠ TWO earlier versions of this paragraph were wrong. The first said the
                     * throw ran before `e.Cancel = true` and re-opened #797 (FALSE — read the
                     * TOP of the handler, not the nearest `e.Cancel` below the block; the
                     * correction is also carried in SingleChatPage.onContextAction). The
                     * second, written to fix the first, said the escape "takes the process
                     * down on Android and iOS" — also FALSE, and disproved by the catch that
                     * this same batch documented forty lines away in iOSWebViewHandler
                     * (#772). Two other comments in SingleChatPage still carry that claim. */
                    if (mailAction)
                    {
                        Utils.openExternal(action_url, Utils.ExternalTarget.MailCompose);
                    }
                    else
                    {
                        Utils.openExternal(action_url);
                    }
                }

                e.Cancel = true;
                return;
            }
            // ★ #1028: the legacy EMPTY `ixian:copy` branch is gone — no shell ever sent it, and a
            // no-op beside the real verb (`ixian:copytext:`, SpixiContentPage.onNavigatingGlobal)
            // would read as the copy path to the next person grepping for one.
            else if (current_url.StartsWith("ixian:sendLog"))
            {
                // TODO perhaps move this whole functionality to Logging class and delete spixi.log.zip on start if exists

                if (File.Exists(Path.Combine(Config.spixiUserFolder, "spixi.log.zip")))
                {
                    File.Delete(Path.Combine(Config.spixiUserFolder, "spixi.log.zip"));
                }

                if (File.Exists(Path.Combine(Config.spixiUserFolder, "ixian.log.tmp")))
                {
                    File.Delete(Path.Combine(Config.spixiUserFolder, "ixian.log.tmp"));
                }

                File.Copy(Path.Combine(Config.spixiUserFolder, "ixian.log"), Path.Combine(Config.spixiUserFolder, "ixian.log.tmp"));

                using (ZipArchive archive = ZipFile.Open(Path.Combine(Config.spixiUserFolder, "spixi.log.zip"), ZipArchiveMode.Create))
                {
                    archive.CreateEntryFromFile(Path.Combine(Config.spixiUserFolder, "ixian.log.tmp"), "ixian.log");
                    if (File.Exists(Path.Combine(Config.spixiUserFolder, "ixian.0.log")))
                    {
                        archive.CreateEntryFromFile(Path.Combine(Config.spixiUserFolder, "ixian.0.log"), "ixian.0.log");
                    }
                }

                if (File.Exists(Path.Combine(Config.spixiUserFolder, "ixian.log.tmp")))
                {
                    File.Delete(Path.Combine(Config.spixiUserFolder, "ixian.log.tmp"));
                }

                SFileOperations.share(Path.Combine(Config.spixiUserFolder, "spixi.log.zip"), "Share Spixi Log File");
            }
            else if (current_url.StartsWith("ixian:joinBot"))
            {
                joinBot();
            }
            else if (current_url.StartsWith("ixian:startApp:", StringComparison.Ordinal))
            {
                string appId = current_url.Substring("ixian:startApp:".Length);
                onStartApp(appId);
            }
            else if (current_url.StartsWith("ixian:startappwith:", StringComparison.Ordinal))
            {
                // Damir 2026-08-13 ("when launching multiuser app we get the legacy
                // contacts list selector, it should be new one same as for group
                // creation"): the shell picked the targets in the REDESIGNED in-shell
                // picker and hands them over here — no WalletRecipientPage push.
                // (The legacy `ixian:startAppMulti` branch that followed this one is gone —
                // Session N; the two prefixes never collided: different literals, Ordinal.)
                onStartAppWith(current_url.Substring("ixian:startappwith:".Length));
            }
            /* ★ Session N (legacy purge): the `ixian:startAppMulti` branch (→ the legacy
             * WalletRecipientPage picker) is DELETED with that page. The only shell that
             * emits the verb is app_details.html, whose OWN WebView routes it to
             * AppDetailsPage (→ HomePage.pickAppTargets, the redesigned picker); the home
             * shell never emitted it, so this branch had no caller. Reversal: git restore
             * WalletRecipientPage.* + this branch + onStartAppMulti/HandlePickAppMultiUser-
             * Succeeded below. */
            else if (current_url.StartsWith("ixian:appDetails:"))   // Q1 review (#266/#267 loop): the colon was missing — a colon-less "ixian:appDetails" threw ArgumentOutOfRangeException on the Substring below
            {
                string appId = current_url.Substring("ixian:appDetails:".Length);
                onAppDetails(appId);
            }
            else if (current_url.StartsWith("ixian:uninstall:", StringComparison.Ordinal))
            {
                // A1: uninstall from the apps-tab ⋮ menu (list-scoped; AppDetailsPage
                // owns the same MiniAppManager.remove for its details-scoped uninstall).
                string appId = current_url.Substring("ixian:uninstall:".Length);
                onUninstallApp(appId);
            }
            else if (current_url.Equals("ixian:cleardetail", StringComparison.Ordinal))
            {
                // ★ L6 (2026-08-31): the shell is about to cover column 0 with a
                // full-shell takeover that belongs to the ACCOUNT context — clear the
                // detail column so a conversation from the chats context does not sit
                // beside it. See closeChatOverlays for why the pane "jumped"
                // and why nothing is restored afterwards.
                // ⚠ NOT reusing ixian:homeoverlay: that one also fires for ordinary
                // sheets (a tx sheet, a row menu — home.html mirrors
                // body[data-overlay-open] to it), and tearing the detail column down
                // every time a sheet opens would be a far worse bug than the one this
                // fixes. A distinct verb says a distinct thing.
                /* ⚠ review: the WIDE gate belongs to the whole verb, not only to the
                 * conversation. The first cut gated one of four, while the shell's
                 * comment promised "a no-op on a narrow window" of all of them — and a
                 * narrow window has no detail column for any of these to be beside. */
                if (rightContent.IsVisible)
                {
                    closeChatOverlays();
                    closeContactDetailsOverlays();
                    closeFormPaneOverlays();
                    closeTxDetailOverlays();
                }
            }
            else if (current_url.StartsWith("ixian:homeoverlay:", StringComparison.Ordinal))
            {
                // AND-29 (#336): the home shell pushes 1/0 whenever a WebView-internal
                // takeover (contacts/new-chat, wallet Receive/Send) opens or closes, so
                // OnBackButtonPressed can route Android hardware back INTO the shell
                // (close the takeover) instead of popping the root and exiting the app.
                /* ⚠ Parsed as a LEVEL, not matched as ":1". An older shell only ever
                 * sent 0 or 1, and those still mean exactly what they meant. */
                string overlayLevel = current_url.Substring("ixian:homeoverlay:".Length);
                bool wasTakeover = homeShellTakeoverOpen;
                homeShellOverlayOpen = overlayLevel != "0";
                homeShellTakeoverOpen = overlayLevel == "2";
                if (wasTakeover != homeShellTakeoverOpen)
                {
                    // The surface under the status bar just changed and NOTHING navigates
                    // when a WebView-internal takeover opens or closes, so nothing else
                    // would repaint it (the AND-7b/#407 reasoning, one surface over).
                    repaintOwnSystemBars();
                }
            }
            else if (current_url.StartsWith("ixian:acceptRequest:", StringComparison.Ordinal))
            {
                // CH2: accept an incoming contact request from the chats-list request card.
                onAcceptRequest(current_url.Substring("ixian:acceptRequest:".Length));
            }
            else if (current_url.StartsWith("ixian:declineRequest:", StringComparison.Ordinal))
            {
                // CH2: decline an incoming contact request from the chats-list request card.
                onDeclineRequest(current_url.Substring("ixian:declineRequest:".Length));
            }
            else if (current_url.StartsWith("ixian:txexplorer:", StringComparison.Ordinal))
            {
                /* ★ #443 (Damir): the TX-DETAILS explorer button opens the TRANSACTION,
                 * as legacy does — not the wallet address. Only an ADDRESS-scoped verb
                 * existed on this page (be-cutover W3), so the mobile tx sheet offered
                 * "View address in Explorer" from a screen that is entirely about one
                 * transaction. The URL mirrors WalletSentPage:130 exactly, so the two
                 * surfaces cannot drift.
                 * ★ Ordinal + colon, checked BEFORE the address verb below — otherwise
                 * StartsWith("ixian:explorer") would never see it anyway, but the order
                 * makes the precedence explicit rather than incidental. */
                string txid = current_url.Substring("ixian:txexplorer:".Length).Trim();
                /* ★ Audit MAJOR-1: the first cut demanded HEX and an Ixian txid is not hex.
                 * Transaction.getTxIdString() returns "<blockHeight>-<Base58Plain>", or
                 * "stk-<n>-<n>-<Base58Plain>" for a staking reward — so the guard refused
                 * every real id and the button opened nothing, while the smoke pin blessed
                 * the regex as if it were the fix. The charset that actually matches is
                 * Base58 plus digits plus the '-' separator, and every character in it is
                 * URL-safe, which is the property the guard exists for. */
                if (txid.Length > 0 && txid.Length <= 128
                    && System.Text.RegularExpressions.Regex.IsMatch(txid, "^[0-9A-Za-z-]+$"))
                {
                    Utils.openExternal(String.Format("{0}?p=transaction&id={1}", Config.explorerUrl, txid));   // the one external-open gate
                }
                else
                {
                    Logging.warn("Refused a malformed txid for the explorer link.");
                }
            }
            else if (current_url.StartsWith("ixian:explorer"))
            {
                Utils.openExternal(Config.explorerUrl + "index.php?p=address&id=" + IxianHandler.primaryWalletAddress);   // the one external-open gate
            }
            else if (current_url.StartsWith("ixian:miniAppsStartNoteHidden", StringComparison.Ordinal))
            {
                Preferences.Default.Set("miniAppsStartNoteHidden", true);
                SpixiLocalization.addCustomString("miniAppsStartNoteHidden", "true");
            }
            else if (current_url.StartsWith("ixian:enableDevMode", StringComparison.Ordinal))
            {
                Preferences.Default.Set("devMode", true);
                devMode = true;
                SpixiLocalization.addCustomString("devMode", "true");
                SpixiContentPage.dropSpareChat("devmode");   // ★ Session P: the `*SL{devMode}` carrier is baked into a document at load
            }
            else if (current_url.StartsWith("ixian:disableDevMode", StringComparison.Ordinal))
            {
                Preferences.Default.Set("devMode", false);
                // ★ S16 #46 r1 (R2 NIT-2): leaving dev mode drops the SpixiFlags switches, so a later dev-mode-on cannot
                // silently revive a stored 0 (they act only with dev mode on — S16PassRules.effectiveFlag).
                Preferences.Default.Remove(SpixiFlags.SecureWalletPassKey);
                Preferences.Default.Remove(SpixiFlags.MediaInputGateKey);
                // ★ perfb1 #46 r1 B-1 / S-5: the four perfb1 switches go too (a stored 1 of the opt-in must not wait for a
                // later dev-mode-on), and the opt-in is OFF in this process at once — before the drop below, so a kept
                // spare goes with it (SpixiFlags.leaveDevMode says why the three ON flags need nothing more).
                foreach (string perfKey in SpixiFlags.PerfB1DevKeys)
                {
                    Preferences.Default.Remove(perfKey);
                }
                SpixiFlags.leaveDevMode();
                devMode = false;
                SpixiLocalization.addCustomString("devMode", "false");
                SpixiContentPage.dropSpareChat("devmode");   // ★ Session P: same
            }
            else if (current_url.StartsWith("ixian:dev", StringComparison.Ordinal))
            {
                Navigation.PushModalAsync(new DevPage());
            }
            else if (current_url.StartsWith("ixian:spixiAppsLink", StringComparison.Ordinal))
            {
                Utils.openExternal(Config.spixiAppsUrl);   // the one external-open gate
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;
        }

        /* ★★ L1 (#640): `onSendIxi` and `onReceiveIxi` are DELETED with WalletSendPage
         * and WalletReceivePage, together with the two legacy wallet verbs that reached
         * them. The wallet composes in-shell (W5/#523) and the
         * Receive takeover owns the address surface (#527/#589). */

        // Q2-⑥ (#268, W8 LANDED): `ixian:sendrequest:` on the home shell — the
        // Receive takeover's "request from a contact" strip. Parse + validate +
        // dispatch lifted VERBATIM from the legacy receive page's onNavigating and
        // onRequest (WalletReceivePage, deleted with ★★ L1 #640); the ONLY deltas are
        // (a) no popPageAsync (HomePage
        // stays), (b) no e.Cancel plumbing (the caller cancels unconditionally).
        // ★ SECURITY.md: requestFunds is a CHAT MESSAGE (an ask) — nothing is
        // signed or broadcast here; the payer later reviews in the native flow.
        private void onSendRequest(string current_url)
        {
            try
            {
                string[] split = current_url.Split(new string[] { "ixian:sendrequest:" }, StringSplitOptions.None);

                // Extract all addresses and amounts
                string[] addresses_split = split[1].Split(new string[] { "|" }, StringSplitOptions.None);

                foreach (var address_amount in addresses_split)
                {
                    if (address_amount == "")
                    {
                        continue;
                    }

                    string[] split_address_amount = address_amount.Split(':');
                    if (split_address_amount.Count() < 2)
                        continue;

                    string recipient = split_address_amount[0];
                    string amount = split_address_amount[1];
                    if (!ExtendedAddress.Validate(recipient))
                    {
                        displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                        return;
                    }
                    string[] amount_split = amount.Split(new string[] { "." }, StringSplitOptions.None);
                    if (amount_split.Length > 2)
                    {
                        displaySpixiAlert(SpixiLocalization._SL("wallet-error-amount-title"), SpixiLocalization._SL("wallet-error-amountdecimal-text"), SpixiLocalization._SL("global-dialog-ok"));
                        return;
                    }

                    // Add decimals if none found
                    if (amount_split.Length == 1)
                        amount = String.Format("{0}.0", amount);

                    IxiNumber _amount = amount;

                    if (_amount == 0 || _amount < (long)0)
                    {
                        displaySpixiAlert(SpixiLocalization._SL("wallet-error-amount-title"), SpixiLocalization._SL("wallet-error-amount-text"), SpixiLocalization._SL("global-dialog-ok"));
                        return;
                    }

                    Address recipient_address = new Address(recipient);
                    Friend? request_friend = FriendList.getFriend(recipient_address);

                    // #268 audit FIX 1/2/3 — RECIPIENT GUARD. A deliberate,
                    // documented DEVIATION from the verbatim lift: legacy
                    // the legacy receive page's onRequest guarded only
                    // `friend != null && amount > 0` and silently did nothing
                    // otherwise (its own `// else error?` at :196 flags the hole).
                    //
                    // The frontend recipient list is NOT a security boundary, and
                    // it cannot even see every bad case:
                    //  · an INCOMING, not-yet-accepted request is routed out of the
                    //    chats list into the Requests feed (loadChats), so that
                    //    contact has no chat row, is never flagged "pending" in the
                    //    shell, and DOES render in the money strip;
                    //  · a group/bot with a custom avatar and no chat row slips past
                    //    the shell's avatar-sentinel + CH1 "kind" heuristics.
                    // Composing a requestFunds toward a peer who has not accepted us
                    // (or toward a group/bot) is the ⑪ "delivery lie" class on a
                    // money surface: the shell latches "Request sent ✓" for a message
                    // that cannot arrive. So: FAIL CLOSED here, and always surface
                    // the rejection (FIX 3 — no more silent no-op).
                    //
                    // FAIL-CLOSED on type: only FriendType.Normal is a 1:1 person;
                    // anything else (Group / Payment / Temporary / any future member
                    // added in Ixian-Core) is rejected rather than allowed.
                    //
                    // ★ BOTH handshake flags are checked, deliberately (Q2 re-review):
                    // `approved` means "I approved THEM" (its only writes are the two
                    // accept handlers — HomePage.onAcceptRequest and
                    // SingleChatPage.onAcceptFriendRequest), so a contact *I* added who
                    // has NOT accepted me yet can still be `approved` — the exact
                    // outgoing-pending recipient this guard exists to reject. The app's
                    // canonical "we are connected" test is `state == Approved`: a friend
                    // that is not Approved has its chat-list excerpt forced to
                    // "waiting for response" (getFriendMessageHelper) and gets NO call
                    // button (SingleChatPage:667). Checking both covers both directions
                    // and cannot reject a contact that shows a normal chat row today.
                    if (request_friend == null
                        || !request_friend.approved
                        || request_friend.state != FriendState.Approved
                        || request_friend.type != FriendType.Normal
                        || request_friend.bot)
                    {
                        // ★ HANDOVER SWEEP G-2: the ADDRESS IS GONE from this line.
                        // `new Address(recipient)` succeeded two statements above, so
                        // `recipient` here is a well-formed wallet address, not a
                        // malformed token — a normal refusal wrote a real peer address
                        // into ixian.log, which DevPage renders and shares. The clean twin
                        // SPayments.handleSendRequest logs a fixed sentence; this one now
                        // matches it, and keeps only the flags, which answer the
                        // diagnostic question and name nobody.
                        Logging.warn("sendrequest: rejected recipient"
                            + " (known: " + (request_friend != null)
                            + ", approved: " + (request_friend != null ? request_friend.approved.ToString() : "n/a")
                            + ", state: " + (request_friend != null ? request_friend.state.ToString() : "n/a")
                            + ", type: " + (request_friend != null ? request_friend.type.ToString() : "n/a")
                            + ", bot: " + (request_friend != null ? request_friend.bot.ToString() : "n/a") + ")");
                        displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                        return;
                    }

                    if (_amount > 0)
                    {
                        FriendMessage? friend_message = Node.addMessageWithType(null, FriendMessageType.requestFunds, request_friend.walletAddress, 0, amount, true);

                        StreamProcessor.transactionRequest(friend_message.id, request_friend, _amount, null, null);
                    }
                }
            }
            catch (Exception ex)
            {
                // ★ Sweep G-3: no `ex`. `new Address(recipient)` runs inside this try and
                // Ixian-Core formats the whole base58 into its exception text.
                Logging.error("Exception occurent for sendrequest action: " + ex.GetType().Name);
                displaySpixiAlert(SpixiLocalization._SL("wallet-request-error-title"), SpixiLocalization._SL("wallet-request-error-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
        }

        public void onContactDetails(Friend friend)
        {
            // Chat header entry (via SingleChatPage) → context 'chat' (#248).
            openContactDetails(friend, true, true);
        }

        /* ★ #839 — a GROUP MEMBER's own page, opened from a member sheet. Deliberately
         * NOT onContactDetails: that one is the CHAT-header entry and titles the surface
         * "Chat info"/"Group info" (#248), which is wrong for a person you tapped inside
         * a room. These are the contacts-DIRECTORY arguments, byte for byte the ones
         * `ixian:details:` already uses (:982) — one router, one context per meaning,
         * rather than a third set of flags invented at a new call site. */
        public void onViewContact(Friend friend)
        {
            openContactDetails(friend, false, false);
        }

        /* Unit 6 (#247): ONE router for every chat-info entry (conversation header
         * tap via SingleChatPage, chats row-menu / contacts directory ixian:details:).
         * ★ #221: ContactDetails keeps its OWN WebView; the conversation WebView is
         * never touched — all coordination is right here in C#.
         *  - wide + conversation open + room  → pane pinned BESIDE the chat (col 2).
         *    Staged full-span with a leading margin so the shell loads at its REAL
         *    width (a zero-width column would lay the WebView out at 0), then pinned
         *    to col 2 in the same frame it becomes visible (onOverlayPresented) —
         *    the column expands exactly when there is painted content to show.
         *  - wide + no conversation OR wide-but-squeezed → the detail slot (col 1):
         *    the info overtakes ONLY the conversation region, the list stays (#248,
         *    Damir F5 item 4 — full-window was wrong on wide windows).
         *  - narrow (single-pane)             → the full-span takeover (= the
         *    conversation region, which spans the window there).
         * chatContext (#248): 'chat' entries (header/row-menu) title "Chat info"/
         * "Group info"; only the contacts directory keeps "Contact details".
         * Re-tapping for the SAME contact toggles the surface closed (Telegram
         * grammar); a different contact rides the "chatinfo" tag-replace (seamless). */
        private void openContactDetails(Friend friend, bool customChatBtn, bool chatContext)
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
                {
                    if (p is ContactDetails open)
                    {
                        if (open.friendAddressString() == friend.walletAddress.ToString())
                        {
                            removePage(open);   // toggle close
                            return;
                        }
                        break;   // different contact — the tag swap closes it after present
                    }
                }

                infoPaneCol2Pending = false;
                // Batch C loop B-MINOR-1: a lingering add-contact/add-app pane would sit
                // STACKED under a col-1 info pane and resurface when it closes — the
                // detail region navigates to the info surface, so the form yields
                // (same close-audit rule as tab/chat/tx navigation).
                closeFormPaneOverlays();
                closeTxDetailOverlays();   // #263 review NIT-1: same stacking class, defense-in-depth
                bool wide = rightContent.IsVisible;
                // #249 (Damir F5 r3): the BESIDE-the-conversation column is ONLY for the
                // OPEN conversation's own info — any other target (a contact from the
                // directory, another chat's row menu) pinned there reads as if it
                // belonged to the visible conversation. Everything else → col 1.
                bool chatOpenIsTarget = SpixiContentPage.getOverlayPages()
                    .Exists(p => p is SingleChatPage scp && scp.friend == friend);
                // Loop fix A-3/B-3: col 0's Width.Value is the star MULTIPLIER when
                // narrow — only meaningful under the wide guard.
                double avail = wide ? (Width - mainGrid.ColumnDefinitions[0].Width.Value - detailMinWidth) : 0;

                if (wide && chatOpenIsTarget && avail >= infoPaneMinWidth)
                {
                    double paneW = Math.Min(infoPaneWidth, avail);
                    infoPaneCol2Pending = true;
                    pushPageLoaded(new ContactDetails(friend, customChatBtn, "2", chatContext), 4000, "chatinfo", -1,
                        null, new Thickness(Math.Max(0, Width - paneW), 0, 0, 0),
                        navKey: "chatinfo:" + friend.walletAddress,
                        revealDelayMs: 0, slideIn: true);   // ★★ V-19 · item 6: show the boot skeleton, slide it in
                }
                else if (wide)
                {
                    // No conversation open, or no room beside it → the detail slot
                    // (stacks OVER an open conversation, covering only its region).
                    pushPageLoaded(new ContactDetails(friend, customChatBtn, "1", chatContext), 4000, "chatinfo", 1,
                        navKey: "chatinfo:" + friend.walletAddress,
                        revealDelayMs: 0, slideIn: true);   // ★★ V-19 · item 6: show the boot skeleton, slide it in
                }
                else
                {
                    pushPageLoaded(new ContactDetails(friend, customChatBtn, null, chatContext), 4000, "chatinfo",
                        navKey: "chatinfo:" + friend.walletAddress,
                        revealDelayMs: 0, slideIn: true);   // ★★ V-19 · item 6: show the boot skeleton, slide it in
                }
            });
        }

        // #251 (Damir F5: the EmptyDetail resting pane stayed DARK after a dark→light
        // pick): it is neither in the NavigationStack nor an overlay nor detailContent,
        // so every re-theme path missed it. Expose it for the SettingsPage setTheme
        // push + the reloadAllPages regenerate.
        public SpixiContentPage? getDefaultDetailContent()
        {
            return defaultDetailContent;
        }

        public void reloadDefaultDetail()
        {
            try
            {
                defaultDetailContent?.reload();
            }
            catch (Exception ex)
            {
                Logging.warn("reloadDefaultDetail: " + ex.GetType().Name);
            }
        }

        /* ★ S9 A3 #1179 (a) (#1247, Damir: "the desktop info pane stays open on a chat switch and reloads for the new peer").
         * Mechanism (tree): onChat closed every ContactDetails before the new chat staged (#247), so the pane went away and the
         * column animated shut. Now, on DESKTOP with a WIDE window, the pane pinned BESIDE the conversation (col 2,
         * infoPaneCol2Page) stays (S9FixRules.infoPaneFollowsChat); when the new conversation PRESENTS, a new ContactDetails
         * for the new peer is staged into the same col-2 geometry with no slide and no column motion (infoPaneSwapNoMotion)
         * and its "chatinfo" tag-replace closes the old pane after it is on glass — the existing different-contact swap
         * (openContactDetails). Each pane keeps its OWN WebView (#221); nothing crosses between them. A load that never
         * presents: the old pane is closed by a backstop after the stage timeout. Col-1 / narrow / mobile: unchanged.
         * UI thread. */
        private bool keepInfoPaneForSwitch(Friend target)
        {
            ContactDetails? beside = infoPaneCol2Open ? infoPaneCol2Page : null;
            bool paneBeside = beside != null && SpixiContentPage.getOverlayPages().Exists(p => ReferenceEquals(p, beside));
            if (!S9FixRules.infoPaneFollowsChat(isDesktopPlatform(), rightContent.IsVisible, paneBeside))
            {
                endInfoPaneFollow();
                return false;
            }
            infoPaneFollow.begin(target.walletAddress.ToString());
            infoPaneFollowFrom = beside;
            int run = ++infoPaneFollowRun;
            ContactDetails? from = beside;
            /* backstop: the new chat never presented, or its pane never did — close the old pane (it describes a peer whose
             * chat is no longer the open one). 4 s chat stage + 4 s pane stage + a margin. */
            Task.Delay(9000).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    if (run != infoPaneFollowRun || from == null)
                    {
                        return;
                    }
                    bool stillOpen = SpixiContentPage.getOverlayPages().Exists(p => ReferenceEquals(p, from));
                    bool chatIsItsOwn = SpixiContentPage.getOverlayPages().Exists(p => p is SingleChatPage scp && scp.friend != null && scp.friend.walletAddress.ToString() == from.friendAddressString());
                    endInfoPaneFollow();
                    if (stillOpen && !chatIsItsOwn)
                    {
                        removePage(from);
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("[INFOPANE] follow backstop failed: " + ex.GetType().Name);
                }
            }));
            return true;
        }

        private void endInfoPaneFollow()
        {
            infoPaneFollow.end();
            infoPaneFollowFrom = null;
            infoPaneSwapNoMotion = false;
        }

        /** ★ S9 A3 #1179 (a): the new conversation is on glass — stage its info pane in place of the old one. */
        private void followInfoPane(SingleChatPage presentedChat)
        {
            try
            {
                string? follow = presentedChat.friend?.walletAddress.ToString();
                ContactDetails? from = infoPaneFollowFrom;
                if (!infoPaneFollow.onChatPresented(follow))
                {
                    return;   // not the followed chat (or already staged) — the follow stays as it is
                }
                // ★ #46 r1 (MAJOR-1): the follow is NOT cleared here — it lives until pane B presents (onPanePresented), so
                // chat A's close (the same-tag sweep, right after this present) leaves pane A on glass meanwhile.
                bool fromOpen = from != null && SpixiContentPage.getOverlayPages().Exists(p => ReferenceEquals(p, from));
                if (!fromOpen || from!.friendAddressString() == follow || !rightContent.IsVisible)
                {
                    endInfoPaneFollow();   // nothing to swap — today's rules from here
                    return;
                }
                double avail = Width - mainGrid.ColumnDefinitions[0].Width.Value - detailMinWidth;
                if (avail < infoPaneMinWidth)
                {
                    endInfoPaneFollow();
                    removePage(from);   // no room beside the new chat any more — today's close
                    return;
                }
                double paneW = Math.Min(infoPaneWidth, avail);
                infoPaneCol2Pending = true;
                infoPaneSwapNoMotion = true;
                pushPageLoaded(new ContactDetails(presentedChat.friend, true, "2", true), 4000, "chatinfo", -1,
                    null, new Thickness(Math.Max(0, Width - paneW), 0, 0, 0),
                    navKey: "chatinfo:" + follow,
                    revealDelayMs: 0, slideIn: false);
                if (P1Perf.enabled)
                {
                    P1Perf.line("infopane follow w=" + (long)Math.Round(paneW));   // dev-only, fixed words + an integer
                }
            }
            catch (Exception ex)
            {
                Logging.warn("[INFOPANE] follow failed: " + ex.GetType().Name);
            }
        }

        // #247: close any open chat-info surface. DIRECT close is safe here — unlike
        // the Account pane there is no held dirty state (nickname override / QR / money
        // actions all commit per-action through their own verbs).
        private void closeContactDetailsOverlays()
        {
            foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
            {
                if (p is ContactDetails)
                {
                    removePage(p);   // #225: removing an open overlay = closeOverlay
                }
            }
        }

        // Batch C (#256 M7/M8): close an open add-contact/add-app form pane when the
        // user navigates the detail region elsewhere (tab switch / chat open / tx
        // open) — same close-audit the chat-info pane gets. ⚠ DIRECT close discards
        // typed-but-unsubmitted form input (an address / app URL) — accepted: the
        // user chose to navigate away, and the forms are one-field short. Damir dial.
        private void closeFormPaneOverlays()
        {
            foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
            {
                // Q1-① (#267): AppDetailsPage now rides the same "formpane" slot
                // (Get-app / apps-tab ⋮ → App details) → same close-audit.
                if (p is ContactNewPage || p is AppNewPage || p is AppDetailsPage)
                {
                    removePage(p);   // #225: removing an open overlay = closeOverlay
                }
            }
        }

        /* ★ L6 (Damir, 2026-08-31): "on desktop it opens contacts, but the right pane
         * jumps to an open chat. Right pane should stay in account empty state."
         *
         * Why it jumped: the Account pane covers the WHOLE grid minus the rail (#245),
         * so it HIDES a conversation pinned in the detail column. Opening Contacts from
         * Account closes that pane, and the conversation underneath was simply revealed
         * again — nothing "opened" at all. The contacts directory is a takeover inside
         * THIS page's WebView, which is grid column 0, so it can never cover column 1
         * by itself.
         *
         * Damir's call: close the conversation and let the welcome pane show. It is NOT
         * restored afterwards — leaving Contacts lands on an empty right pane, which he
         * chose over carrying a restore-what-was-there state across the visit.
         *
         * ⚠ WIDE ONLY. On a narrow window a conversation is a full-screen overlay and
         * nothing is beside anything; closing one there would shut a screen the user is
         * standing on. The caller gates it and this gate is the belt.
         *
         * A conversation holds no unsaved state — a half-typed message lives in the
         * shell's own draft store (spixi.draft.<addr>, CH7) and survives.
         *
         * ★★ #897 — A SECOND CALLER, AND IT SUPERSEDES L6's NEGATIVE (renamed with it:
         * "ForContacts" would now be a lie). Damir, 2026-09-18: clicking through wallet
         * transactions on desktop "weirdly fade in in the pane, briefly revealing the actual
         * chat screen of some chat below".
         *
         * It is THE SAME DEFECT L6 fixed, with a different trigger. L6's reasoning was that
         * the Account pane HID a pinned conversation, so closing that pane REVEALED one the
         * user never opened. The wallet's tx detail covers the same column: while it stages,
         * swaps or repaints, the conversation underneath shows through. L6 scoped its
         * decision to "a plain tab switch does NOT close the conversation" only because no
         * one had yet seen a tab switch reveal one — the wallet case was not in front of it.
         *
         * ★ And the sweep was already making this argument. `closeTxDetailOverlays` sits in
         * the same tab branch because "the tx detail belongs to the wallet tab" (#263). By
         * exactly that rule the conversation belongs to the CHATS tab; the list was simply
         * missing an entry, and it reads like it was meant to be exhaustive.
         *
         * ⚠ THE TRADE IS DAMIR'S OWN, MADE TWICE NOW: leaving and returning lands on an
         * empty right pane rather than the conversation. He chose that for Contacts over
         * carrying restore-what-was-there state; this extends it to the other tabs.
         * ⚠ NOT on tab1 — tapping Chats while a conversation is open (and home.html's Fix #8
         * boot echo, which sends ixian:tab:tab1) must leave it alone.
         * ⚠ A conversation that is CLOSED is one `Utils.getChatPage` no longer finds, so an
         * arriving message notifies instead of rendering silently into a hidden page
         * (Node.cs:1164) — which is the correct behaviour for a chat that is not open. */
        /* ★ S20G F-1: `anyWidth` = Account (onSettings) — it covers a conversation on a narrow window too (the phone's
         * "Open Settings" from a chat), so there the belt is off. Every other caller keeps the wide-only belt. */
        private void closeChatOverlays(bool anyWidth = false)
        {
            if (!rightContent.IsVisible && !anyWidth)
            {
                return;
            }
            foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
            {
                if (p is SingleChatPage)
                {
                    removePage(p);   // #225: removing an open overlay = closeOverlay
                }
            }
            /* ★ #902 (the #46 loop over #897, MINOR): A CONVERSATION THAT IS STILL STAGING IS
             * NOT IN THE LIST ABOVE. `getOverlayPages()` enumerates presented overlays; between
             * the row tap and the present (~110-400 ms on the spare path, up to the 4 s
             * failsafe on the fallback) the page is `activePreload` — which is exactly why
             * `Utils.getChatPage` checks BOTH. Tap a chat row, then Wallet inside that window,
             * and the sweep found nothing to close; the conversation then presented pinned in
             * the detail column on the wallet tab — the state #897 exists to forbid — and sat
             * there until the next switch.
             * `popPageAsync()` on a staging page = mark abandoned + cancelPreload (its own
             * second branch); it never pops a real page. A blank pre-warm spare has no friend
             * and is never `activePreload` while idle — the friend test is the belt.
             * REVERSAL: delete this and a fast chat-then-Wallet double tap strands a live
             * conversation under the wallet again. */
            if (SpixiContentPage.getStagingPage() is SingleChatPage staging && staging.friend != null)
            {
                staging.popPageAsync();
            }
            SpixiContentPage.cancelTakenWarmingSpare("close");   // ★ #1132 lever 5: a spare taken WARMING stages friendless until its onload — it goes too (the user left: no cold re-run)
        }

        // #263: same close-audit for the tx-detail overlay ("txdetail", pinned col 1
        // on wide) — leaving the wallet context closes it. View-only, no held state.
        private void closeTxDetailOverlays()
        {
            foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
            {
                if (p is WalletSentPage)
                {
                    removePage(p);   // #225: removing an open overlay = closeOverlay
                }
            }
            /* #902 r2: the SAME staging hole closeChatOverlays closed, with the roles swapped —
             * tap a wallet row, then Chats inside the present window, and the detail presented
             * pinned on the chats tab. Safe for every caller: the others (onChat, the
             * contact-details router) push a page of their own straight after, which supersedes
             * a staging one anyway.
             * ⚠ NOT extended to closeContactDetailsOverlays / closeFormPaneOverlays: those run
             * from onOverlayClosed during a tag-replace, where a page of the same type can be
             * LEGITIMATELY staging — dropping it there would eat the user's tap. Logged (#902). */
            if (SpixiContentPage.getStagingPage() is WalletSentPage stagingTx)
            {
                stagingTx.popPageAsync();
            }
        }

        /* ★★ THE NATIVE PAYMENT PAGE IS REMOVED (Damir decision 4, 2026-08-29:
         * "Nothing of legacy must exist in the new app. It shouldn't be in the code.
         * If we are missing anything we will build newly.")
         * `onConfirmPaymentRequest` existed only to push WalletContactRequestPage. Its
         * job is done in place now: Pay opens the review sheet and SPayments.handlePayRequest
         * signs behind the native confirm, and Decline is a button on the card.
         * ⚠ Removing that page also removed a real hazard: its own onSend SIGNED AND
         * BROADCAST with no native confirm and dereferenced a null requestMsg and a null
         * transaction — the white error page on a canceled request. */

        public async void quickScan()
        {
            var scanPage = new ScanPage();
            scanPage.scanSucceeded += HandleScanSucceeded;
            await Navigation.PushAsync(scanPage, Config.defaultXamarinAnimations);
        }
        private void HandleScanSucceeded(object sender, SPIXI.EventArgs<string> e)
        {
            processQRResult(e.Value);
        }

        // ★ #523: scan started FROM the send compose. The decoded payload goes back
        // to the shell verbatim (`quickScanResult` → setSendAddress parses addr /
        // addr:ixi / addr:send:amount). No page navigation, nothing signed.
        public async void quickScanForSend()
        {
            var scanPage = new ScanPage();
            scanPage.scanSucceeded += (sender, e) =>
            {
                popPageAsync();
                // ★ Batch W loop r1 B-4: the hero scan now lands here too (W-e), so a
                // non-Ixian QR must not be dumped into the money compose — the same
                // ExtendedAddress.Validate gate processQRResult applies, then the
                // legacy invalid-address alert. The payload's address is the part
                // before the first ':' (addr · addr:ixi · addr:send:amount).
                string payload = e.Value ?? "";
                // ★ Session T walk A7: the inline IndexOf copy that used to sit here is now
                // Utils.scanAddressOf — same rule, one home. Three sites had their own copy
                // of "where does the address end" and the contact one had a different answer.
                string addr = Utils.scanAddressOf(payload);
                bool valid = false;
                try { valid = ExtendedAddress.Validate(addr); } catch (Exception) { valid = false; }
                if (!valid)
                {
                    Logging.warn("Scanned payload is not an Ixian address");
                    displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                    return;
                }
                /* ★ Handover sweep O-14: the ADDRESS is validated above, the TAIL was not.
                 * A QR is a payload a stranger prints, and everything after the first ':'
                 * crossed into the wallet document and pre-filled the money compose.
                 * Utils.safeScanPayload keeps only the closed grammar the shell parses and
                 * drops any other tail. It re-formats nothing: an accepted amount is echoed
                 * character for character, so this cannot alter a number. Nothing that is
                 * parsed, signed or broadcast changes — the native confirm still re-reads
                 * recipient, amount and fee, and it is still the only thing that signs. */
                payload = QrAmountRule.strictScanPayload(payload, Fixb6Flags.QrAmountStrict); Utils.sendUiCommand(this, "quickScanResult", Utils.safeScanPayload(payload));
            };
            await Navigation.PushAsync(scanPage, Config.defaultXamarinAnimations);
        }

        public void processQRResult(string result)
        {
            popPageAsync();

            /* ★ Session T: the shell's ADD-APP screen asked for this scan. An app link is
             * not a contact address, so it is answered before the contact branch below —
             * with AppNewPage's own heuristic, not a second opinion.
             * ⚠ ABOVE the ":send" split ON PURPOSE: an app link that happened to contain
             * that literal would otherwise fall into the payment branch, fail
             * ExtendedAddress.Validate and be dropped with only a log line. */
            if (appScanToShell)
            {
                appScanToShell = false;
                /* ⚠ ":ixi" AND NOT Utils.scanAddressOf — an app link contains "://", so the
                 * address-of rule would cut it to "https". The contact branch below uses the
                 * opposite rule for the opposite reason; GATE 55 pins both so a tidy-up that
                 * makes them agree fails instead of truncating every app link. */
                string appUrl = result.Contains(":ixi")
                    ? result.Split(new string[] { ":ixi" }, StringSplitOptions.None)[0]
                    : result;
                if (appUrl.Length > 20 && appUrl.Length < 128)
                {
                    Utils.sendUiCommand(this, "setScannedData", appUrl);
                }
                else
                {
                    Utils.sendUiCommand(this, "showUrlError");
                }
                return;
            }


            // Check for add contact
            string[] split = result.Split(new string[] { ":send" }, StringSplitOptions.None);
            if (split.Count() > 1)
            {
                // ★ #523/#524: a payment QR now lands in the SHELL compose — the shell
                // opens it and setSendAddress parses the payload. The legacy
                // legacy send-page route is retired with the other native money pages
                // at the §5 repoint; this exe always ships the compose-capable shell.
                try
                {
                    if (!ExtendedAddress.Validate(split[0]))
                    {
                        throw new Exception("address validation failed");
                    }
                    // ★ Handover sweep O-14: the same tail guard as quickScanForSend above.
                    result = QrAmountRule.strictScanPayload(result, Fixb6Flags.QrAmountStrict); Utils.sendUiCommand(this, "quickScanResult", Utils.safeScanPayload(result));
                }
                catch (Exception ex)
                {
                    /* ★ Sweep G-3: no ex.Message. ExtendedAddress.Validate builds an Address
                     * from the scanned string, and Ixian-Core's Address constructor formats
                     * the whole base58 token into its exception text. ixian.log is rendered
                     * by DevPage and shared in one tap. */
                    Logging.error("Invalid address format in a scanned payload: " + ex.GetType().Name);
                }
                return;
            }

            /* ★ Session T walk A7 — THE TAIL COMES OFF HERE, for both consumers.
             * `split` above is on ":send" alone, so a plain contact QR (`addr:ixi`, which is
             * what Spixi's own contact QR encodes) arrived with ":ixi" still on it: the shell
             * filled its field with a string ExtendedAddress.Validate refuses, and the page
             * push below handed the same string to ContactNewPage. Damir scanned one and
             * could not add the contact. Utils.scanAddressOf is the grammar's one reader. */
            string id_to_add = Utils.scanAddressOf(split[0]);
            /* ★ Session T: the shell's add-contact screen asked for this scan, so the result
             * goes back INTO it — pushing a ContactNewPage here would boot the WebView this
             * batch exists to avoid, and would leave the shell's own panel underneath it. */
            if (contactScanToShell)
            {
                contactScanToShell = false;
                Utils.sendUiCommand(this, "onContactScanResult", id_to_add);
                return;
            }
            var contactNewPage = new ContactNewPage(id_to_add);
            contactNewPage.pickSucceeded += (sender, e) =>
            {
                HandlePickSucceeded(sender, new() { new ExtendedAddress(e.Value) }, null, false);
            };
            Navigation.PushAsync(contactNewPage, Config.defaultXamarinAnimations);
            return;
        }

        // #265 (Damir ⑤): the in-shell group setup's avatar pick — the temp-file
        // convention the legacy picker used, so HandlePickSucceeded promotes it onto
        // the created group unchanged. C# owns the path; the WebView only says "pick".
        // ★ Session N (legacy purge): this is now the ONE home of the temp path. The
        // legacy WalletRecipientPage carried a static `temporaryImagePath` that was only
        // made absolute inside its ctor (Opus review MAJOR-2 — the in-shell flow never
        // constructed that page, so the static's default was a bare relative name); the
        // page is deleted and every reader resolves through this helper instead.
        private static string groupAvatarTempPath()
        {
            return Path.Combine(IxianHandler.localStorage.avatarsPath, "avatar-tmp.jpg");
        }

        // MAJOR-3: an ABANDONED pick (photo chosen, then the user backs out) would be
        // promoted onto the NEXT group created — and shipped to its members. The legacy
        // picker deleted the temp file when it opened; do the same at every entry to the
        // in-shell group flow.
        private void clearGroupAvatarTemp()
        {
            try
            {
                string p = groupAvatarTempPath();
                if (File.Exists(p))
                {
                    File.Delete(p);
                }
            }
            catch (Exception ex)
            {
                Logging.warn("clearGroupAvatarTemp: " + ex.GetType().Name);
            }
        }

        private async Task onGroupAvatarAsync()
        {
            SpixiImageData? spixi_img_data = await SFilePicker.PickImageAsync();
            if (spixi_img_data == null || spixi_img_data.stream == null)
            {
                // MINOR-6: a CANCELLED pick must release the shell's one-shot latch,
                // else the avatar button stays dead for the panel's life.
                Utils.sendUiCommand(this, "loadGroupAvatar", "");
                return;
            }
            try
            {
                byte[]? image_bytes;
                using (MemoryStream ms = new MemoryStream())
                {
                    spixi_img_data.stream.CopyTo(ms);
                    spixi_img_data.stream.Close();
                    image_bytes = SFilePicker.ResizeImage(ms.ToArray(), 960, 960, 80);
                    if (image_bytes == null)
                    {
                        Utils.sendUiCommand(this, "loadGroupAvatar", "");
                        return;
                    }
                }
                string path = groupAvatarTempPath();
                File.WriteAllBytes(path, image_bytes);
                Utils.sendUiCommand(this, "loadGroupAvatar", Utils.imageToDataUri(path));   // X1
            }
            catch (Exception ex)
            {
                Logging.error("onGroupAvatarAsync: " + ex.GetType().Name);
                Utils.sendUiCommand(this, "loadGroupAvatar", "");   // release the latch
            }
        }

        // popFirst=false: the in-shell create-group flow (#265) has NO pushed page to
        // pop — popPageAsync() there would pop HomePage itself off the nav stack.
        private async void HandlePickSucceeded(object? sender, List<ExtendedAddress> addresses, string? groupName, bool blindMode, bool popFirst = true)
        {
            if (addresses.Count == 0)
            {
                // i18n-C# (Session AD): was raw English in every locale
                await displaySpixiAlert(SpixiLocalization._SL("wallet-send-norecipients"), SpixiLocalization._SL("chat-new-norecipient-text"), SpixiLocalization._SL("global-dialog-ok"));
                return;
            }

            bool hideParticipantAddresses = blindMode;
            Address address = addresses.First().RoutingAddress;

            if (addresses.Count > 1)
            {
                // group
                if (string.IsNullOrEmpty(groupName))
                {
                    Logging.error("Group name is null for group chat creation.");
                    return;
                }

                /* ★ #1166 V-4 (#1141): Core rejects a createGroup with more than 10 participants on EVERY receiver
                 * (CreateGroupMessage.cs:58 throws in the parse, caught at CoreStreamProcessor.cs:1598) while the creator
                 * still gets the group — nobody joins and nobody is told. The picker caps at 10 (contacts-shell.js
                 * GROUP_MAX_MEMBERS); this is the belt for any other way in: an alert, and no CreateGroup. */
                if (GroupLimit.exceeds(addresses.Count))
                {
                    await displaySpixiAlert(SpixiLocalization._SL("group-limit-title") ?? "Too many members",
                        SpixiLocalization._SL("group-limit-text") ?? "A group can have up to 10 members besides you.",
                        SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                    return;
                }

                var contacts = addresses.ToOrderedDictionary(x => x.RoutingAddress, x => FriendList.getFriend(x.RoutingAddress)?.nickname, new AddressComparer());
                var g = GroupChat.CreateGroup(new Address(IxianHandler.getWalletStorage().getPrimaryPublicKey()), contacts, groupName, hideParticipantAddresses);
                if (g != null)
                {
                    // Session N: one resolver (groupAvatarTempPath, always rooted) — the
                    // legacy static this used to read is gone with WalletRecipientPage.
                    string avatarPath = groupAvatarTempPath();
                    if (File.Exists(avatarPath))
                    {
                        var avatar = File.ReadAllBytes(avatarPath);
                        byte[] resized_avatar = SFilePicker.ResizeImage(avatar, 128, 128, 100);
                        FriendList.setAvatar(g.walletAddress, avatar, resized_avatar, null);
                        File.Delete(avatarPath);
                    }
                    var cgm = new SpixiMessage(SpixiMessageCode.createGroup, new CreateGroupMessage(g.metaData.botInfo.randomId, groupName, contacts, new(), hideParticipantAddresses).getBytes());
                    CoreStreamProcessor.sendSpixiMessage(g, cgm);
                    writeCreatedGroupLine(g);   // ★ S9 A3 8-GRP-ADD (#1243 (1)): the owner's {7} line — the list shows the group now
                }
                else
                {
                    // pre-existing (review housekeeping): `address = g.walletAddress` sat
                    // OUTSIDE this guard → NRE in an async void if CreateGroup returned
                    // null. The in-shell flow is a new caller — fail loud, don't crash.
                    Logging.error("Group creation failed (CreateGroup returned null).");
                    return;
                }
                address = g.walletAddress;
            }
            else
            {
                Friend? friend = FriendList.getFriend(address);

                if (friend == null)
                {
                    return;
                }
            }

            try
            {
                if (popFirst)
                {
                    popPageAsync();
                }
                onChat(address, null);
            }
            catch (Exception ex)
            {
                Logging.error("Navigation failed: " + ex.Message);
            }
        }

        /* ★ S9 A3 8-GRP-ADD (#1243 (1), #1247): "You created this group" — the OWNER's twin of the members' {7} line
         * (StreamProcessor.writeAddedToGroupLine, #1231). Mechanism (walk #1243): the chats list skips a friend whose
         * lastMessage is null (HomePage's list builders), and a group the owner just created holds no message — the members
         * saw their group only because their {7} line gave it one. The SAME id {7} (UnreadRule.AddedToGroupLineId: no unread,
         * no notification, no read receipt, no reply / edit — the shell draws id 07 as the system chip), the same channel 0,
         * written only into a group with zero stored rows and no last message (S9FixRules.writesCreatedLine). Timestamp 0 =
         * now (Core stamps the local time — this device IS the sender). The text is C#'s own string (`chat-group-you-created`,
         * Resources/Raw/lang/*.txt), never a format. A local line: nothing is sent, an old app sees nothing new. The log
         * names nothing. */
        private static void writeCreatedGroupLine(Friend? group)
        {
            try
            {
                if (group == null || group.type != FriendType.Group)
                {
                    return;
                }
                List<FriendMessage>? stored = group.getMessages(0);
                if (!S9FixRules.writesCreatedLine(true, stored?.Count ?? -1, group.metaData.lastMessage != null))
                {
                    return;
                }
                string text = S9FixRules.createdLine(SpixiLocalization._SL(S9FixRules.CreatedKey), SpixiLocalization._SL(S9FixRules.MembersSeeKey));   // ★ S10 P3 (#1254): two lines
                Node.addMessageWithType(new byte[] { UnreadRule.AddedToGroupLineId }, FriendMessageType.standard, group.walletAddress, 0, text, false, null, 0, false, false);
                UIHelpers.shouldRefreshContacts = true;
                Logging.info("createGroup: the created-group line was written");
            }
            catch (Exception e)
            {
                Logging.warn("createGroup: the created-group line failed (" + e.GetType().Name + ")");
            }
        }

        /* ★ AND-7b (#407, Damir F5 2026-08-19): THE HOME SHELL IS THE EXCEPTION.
         *
         * Full bleed put the WebView under the status bar, so the pixels behind the clock
         * are whatever the shell paints there — and this shell paints two different things
         * depending on the tab: a THEMED topbar on Chats and Apps, and the DARK HERO on
         * Wallet. A single page-level colour was therefore wrong on one tab or the other,
         * and the reported symptom was dark glyphs over the dark wallet hero.
         *
         * Damir's rule, verbatim: the wallet and the launch flow ALWAYS carry light
         * glyphs; every other screen follows the app theme. The launch flow already gets
         * that for free (intro.html is a fixed dark surface); this is the wallet half.
         * tab2 is the wallet tab (HomePage's own tab ids, see the ixian:tab: branch). */
        /* ★ S17 (#1338, 🟡 NEW push, P26): setWhatsNew {"version":"<digits>","show":true|false} — show = the stored seen version
         * (SLocalOnlyStore, local only) differs from this build's. A fresh install (create OR restore) has none, so it shows once
         * (Damir 20:43). An invalid Config.version pushes nothing. The FE owns the per-release table and answers
         * ixian:whatsnew:done at once when it has none (a silent bump). Shared by SettingsPage (the About row's badge). */
        internal static void pushWhatsNewTo(SpixiContentPage page)
        {
            if (!SpixiFlags.S17Bridge)
            {
                return;
            }
            string v = S17Rules.versionDigits(Config.version);
            if (v.Length == 0)
            {
                return;
            }
            string json = S17Rules.pushJson(v, S17Rules.shouldShow(SLocalOnlyStore.get(S17Rules.SeenKey), v));
            if (json.Length > 0)
            {
                Utils.sendUiCommand(page, "setWhatsNew", json);
            }
        }

        private void pushWhatsNew()
        {
            pushWhatsNewTo(this);
        }

        internal static void markWhatsNewSeen()
        {
            if (!SpixiFlags.S17Bridge)
            {
                return;
            }
            string v = S17Rules.versionDigits(Config.version);
            if (v.Length > 0)
            {
                SLocalOnlyStore.set(S17Rules.SeenKey, v);
            }
        }

        protected override string systemBarSurfaceColorString()
        {
            /* ★ L6 review MAJOR-2. The hero colour is right for the WALLET TAB and wrong
             * for anything covering it. A full-shell takeover paints --surface-screen
             * from y=0, so while one is up the strip must be the screen surface or the
             * glyph contrast is computed against a colour that is not on screen.
             * ⚠ This also closes a PRE-EXISTING hole rather than only the one L6 opened:
             * the wallet's own Receive/Send takeover is reached FROM tab2 and has always
             * had it. L6 made it reachable a second way (Wallet → Account → Contacts no
             * longer forces tab1), which is how the review found it. */
            if (currentTab == "tab2" && !homeShellTakeoverOpen)
            {
                return ThemeManager.getHeroColorString();
            }
            return base.systemBarSurfaceColorString();
        }

        private void joinBot()
        {
            joinCommunity();
        }

        /* ★ Item 6 (#397/#400): the join is a SHARED STATIC now — the
         * BackupPage.backupAccount() precedent (#243), which is how the Account Backup row
         * and the dead onboarding tail already shared one code path.
         *
         * Why: the community CTA lives in the chat-list EMPTY STATE, and that state
         * disappears the moment the user adds any ordinary contact — so the one door into
         * the community closed forever after the first contact. Damir's dial (#397): keep
         * the empty-state CTA AND add a permanent row in How to use. How to use is rendered
         * by SettingsPage, which does NOT handle ixian:joinBot and must not grow a second
         * copy of the addFriend call. Body moved here VERBATIM; no new verb on either page.
         *
         * Still opt-in: nothing is added until a row is tapped. Tapping twice is safe, but
         * NOT because the request is re-sent: FriendList.addFriend returns NULL when the
         * address is already in the list (Ixian-Core FriendList.cs:366-370), so a repeat
         * tap is a complete no-op — no save, no second contact request, no refresh. That is
         * the safe failure; the ROW's confirmation copy is worded to be true either way. */
        public static void joinCommunity()
        {
            Friend? friend = FriendList.addFriend(FriendType.Normal, FriendState.RequestSent, new Address("419jmKRKVFcsjmwpDF1XSZ7j1fez6KWaekpiawHvrpyZ8TPVmH1v6bhT2wFc1uddV"), null, "Spixi Group Chat", null, null, 0);
            if (friend != null)
            {
                friend.save();
                SRequestIgnore.remove(friend.walletAddress.ToString());   // ★ #985 (r3): the user's own request is their latest word — take it off the ignore list BEFORE the send

                UIHelpers.shouldRefreshContacts = true;

                CoreStreamProcessor.sendContactRequest(friend);

                if (friend.approved)
                {
                    CoreProtocolMessage.resubscribeEvents();
                }
            }
        }

        // Workaround for Android - sometimes the order of the screens isn't correct
        private void setAsRoot()
        {
            try
            {
                foreach (var page in Navigation.NavigationStack.ToList())
                {
                    if (page == this)
                    {
                        continue;
                    }
                    removePage(page);
                }
            }
            catch (Exception e)
            {
                Logging.error("Exception occured while setting HomePage as root: {0}", e);
            }
        }

        private void onLoaded()
        {
            // #337 audit MAJOR (AND-29): every ixian:onload = a FRESH home document —
            // nothing is open in it, but a takeover/sheet may have been open when the
            // old document was torn down (OS theme flip → reloadAllPages, language
            // reloadShell, renderer crash). A stale `true` would swallow EVERY
            // hardware back (homeBack closes nothing, we return true) with no heal.
            homeShellOverlayOpen = false;
            homeShellTakeoverOpen = false;
            // …and a FRESH document holds no app rows either — the next tab3 entry must
            // force one push (PERF latch, see appsPushedToShell).
            appsPushedToShell = false;
            System.Threading.Interlocked.Increment(ref txDocGen);   // ★ #1132 lever 2: …nor wallet rows (the tab2 entry forces one push; A-N5 generation)
            avatarLedger.reset();   // ★ #1166 P-04: …nor any avatar (setAvatarFor goes again, once per address)

            setAsRoot();

            UIHelpers.shouldRefreshContacts = true;
            UIHelpers.refreshAppRequests = true;

            Utils.sendUiCommand(this, "selectTab", currentTab);

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(IxianHandler.localStorage.getOwnAvatarPath()));   // X1

            Utils.sendUiCommand(this, "setVersion", Config.version + " BETA (" + Node.startCounter + ")");

            string address_string = new ExtendedAddress(IxianHandler.getWalletStorage().getPrimaryAddress(), AddressPaymentFlag.OfflineTag, null).ToString();
            Utils.sendUiCommand(this, "setAddress", address_string);

            Utils.sendUiCommand(this, "setHideBalance", hideBalance.ToString());

            /* #836: a FRESH document knows nothing about the pane, and OnPageSizeChanged
             * may not fire again before the user reaches Add contact. Re-arm the latch so
             * the state is re-sent to THIS document (the value is unchanged, but the
             * document that heard it is gone — the #189/#357 class of latch bug). */
            paneAvailablePushed = -1;
            pushPaneAvailable();

            // ★ W5 (#523): declare the money-compose capability for this build.
            // ★★ L1 (#640): there is no legacy flow behind this gate any more — the
            // shell's Send button opens the compose, or it does nothing.
            // ★ S11 A (#1262): + hints — this exe handles ixian:hint:* and pushes setHints (the counters, right below).
            // ★ S11 A2 (#1263, R2-m4): + updateHelp — this exe handles ixian:updateHelp (the update card's link).
            // ★ S12 A (#1267): + hintHelp — this exe handles ixian:hintHelp:<id> (a hint card's web Learn more).
            // ★ S17 (#1338, P26): + whatsnew — this exe pushes setWhatsNew and handles ixian:whatsnew:done (flag SpixiFlags.S17Bridge).
            // ★ S17 F (#1340, P28): + moments — setMoments / momentAnswer and the ixian:moment:* verbs (flag SpixiFlags.S17Moments).
            // ★ V1A-M M1 (P31): + ixihelp — the "What is IXI?" moment (an S17 moment: both flags). M2: + wordtips — the word tips'
            //   ixian:hint:done:<word id> (flag SpixiFlags.V1Hints).
            Utils.sendUiCommand(this, "setCaps", "composeSend,hints,updateHelp,hintHelp" + (SpixiFlags.S17Bridge ? ",whatsnew" : "") + (SpixiFlags.S17Moments ? ",moments" : "") + (SpixiFlags.S17Moments && SpixiFlags.V1IxiHelp ? ",ixihelp" : "") + (SpixiFlags.V1Hints ? ",wordtips" : "") + (MacfixaFlags.SwipeTouchLock ? ",swipeTouchLock" : "") + (Fixb6Flags.QrAmountStrict ? ",qrAmountStrict" : ""));
            pushHints();
            pushWhatsNew();
            SMoments.pushTo(this);   // ★ S17 F (#1340): the moment state (no-op with the flag OFF)

            // ★ D-20 (#357): the "Connecting…" state died with the document. warningDisplayed
            // is a C# field, so it survives every shell reload (language re-bake, theme, WebView
            // recovery) — the offline branch of updateScreen then tests !warningDisplayed and
            // never re-pushes, so a fresh document while OFFLINE showed normal titles.
            // SingleChatPage already resets its own latch on every load (:714); this is the
            // HomePage half. Belt-and-braces with the reload()/reloadShell() resets —
            // ixian:onload is a known-racy handshake on WinUI (#340 C-MAJOR-1c).
            // ★ Loop r1 (#357 r2): push the ANSWER, not just the flag. An OnAppearing tick
            // during the reload window can QUEUE a "Connecting…" push into the fresh
            // document and set the latch; the onLoaded reset then wiped the latch AFTER
            // that push painted, and the online branch (`if (warningDisplayed)`) never
            // sent the clear — a fresh document could wear "Connecting…" while online.
            // An unconditional clear makes the fresh document's state KNOWN-empty; the
            // updateScreen() call below re-pushes the warning within a tick if the app
            // is really offline, and the update-available banner re-pushes on the next tick
            // too (#383 dropped the C#-side push latch — the shell owns the dismissal).
            Utils.sendUiCommand(this, "showWarning", "");
            warningDisplayed = false;

            try
            {
                updateScreen();
                webView.FadeTo(1, 150);
            }
            catch (Exception ex)
            {
                Logging.error("Exception occured in updateScreen call from onLoaded: {0}", ex);
            }

            checkForRating();
            scheduleAppsPrePush(true);   // ★ S11 F (#1262): the same M4 order rule as the wallet's, below
            scheduleWalletPrePush(true);   // ★ S10 F6 #46 r1 (M4): bootDropped may have come BEFORE this onload
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
        }

        /* ★ S11 A (#1262, 🟡 NEW push, cap `hints`): the hint counters (SHints) → the home shell, which picks the tip.
         * Sent from onLoaded (a fresh document — firstSeen is written there on the first load) and again by SettingsPage
         * when the "Tips on the Chats screen" switch moves, so an open hint goes the moment hints are turned off. */
        public void pushHints()
        {
            try
            {
                Utils.sendUiCommand(this, "setHints", SHints.pushJson(SHints.nowMs()));
            }
            catch (Exception e)
            {
                Logging.warn("hints: the push failed (" + e.GetType().Name + ")");
            }
        }


        /* ★★ L1 (#640): the `onSend` / `onReceive` XAML handlers are DELETED. Nothing in
         * HomePage.xaml bound them — they were the pre-redesign toolbar's clicks — and
         * the pages they pushed no longer exist. */

        public void onSettings(object sender, EventArgs e)
        {
            // Unit 2 (#240): with the Account as a PANE the home rail stays live while
            // it is open — a second Account tap must not stage a duplicate SettingsPage.
            // If one is already open (possibly buried under a chat overlay), close the
            // overlays stacked ABOVE it so it resurfaces, and stop.
            if (SpixiContentPage.getOverlayPages().Exists(p => p is SettingsPage))
            {
                while (!(SpixiContentPage.getTopOverlay() is SettingsPage)
                    && SpixiContentPage.closeTopOverlay())
                {
                }
                return;
            }

            fromSettings = true;
            /* ★ S20G F-1 (flag S20G, P30): opening Account CLOSES the open conversation first, exactly as a Wallet / Apps
             * tab switch does (#897). SettingsPage presents as an overlay ABOVE a chat (replaces: null, both branches
             * below), so the chat stayed in getOverlayPages → Utils.getChatPage found it → isChatScreenDisplayed was TRUE
             * under Account: a message that arrived then raised no unread count / rail badge (Node.cs, the #1148 rule)
             * and SingleChatPage.updateMessageReadStatus sent a READ RECEIPT for a message nobody saw. Both branches:
             * the desktop rail pane AND the phone path (a chat's "Open Settings" → SettingsPage.openAt), so the sweep
             * runs WITHOUT its wide-only belt here. Before every presentation path below (warm claim, parked re-present,
             * fresh push). Closing Account afterwards lands on the chats list with no conversation — Damir's #897 trade.
             * OFF = the old path (the chat stays under Account). */
            if (S20GRules.closeChatOnAccount(SpixiFlags.S20G))
            {
                closeChatOverlays(true);
            }
            // Load-then-move (N3): Account opens as a #225 overlay. #245 (Damir: "same
            // peer as wallet/apps/chats, NOT a distant pane"): on a WIDE window the
            // settings WebView spans the WHOLE grid minus the rail strip — the home
            // rail (inside the home WebView, leading railWidthDip) stays visible and
            // live beside it. Inside, the shell renders the hub in the LIST-column
            // slot (width pushed via setPaneMetrics, aligned with the chats column)
            // and sublevels in the detail region — exactly the desktop demo layout.
            // One WebView, one trust domain (settings only); the chat wall (#221) is
            // untouched. Narrow windows keep the full-span takeover.
            bool wide = rightContent.IsVisible;

            /* ★ A9 (#348, Damir Android F5): "in LANDSCAPE, with Account selected, the
             * left strip is not covered and the bottom controls are not visible."
             *
             * Both halves come from ONE false premise. The peer-pane inset exists to
             * leave the home shell's 72dip NAV RAIL visible beside the Account pane, and
             * the settings shell hides its own bottom nav in pane mode because that rail
             * is supposed to be the exit (settings.html:86). But the rail is drawn by the
             * home WEBVIEW and is gated on `:root[data-desktop]`, which is a UA sniff
             * that never fires on Android (home.html:11 — the UA carries "Android").
             *
             * So on Android there IS no rail. The only test in the app was a 700-DIP
             * WIDTH check (OnPageSizeChanged:262), and a landscape phone is 700-950 DIP
             * wide — so it took the desktop branch, the 72dip strip was left uncovered
             * over a mobile layout that has nothing there, and the shell hid its own tab
             * bar in favour of a rail that does not exist. No full tab bar anywhere.
             *
             * The pane is now gated on the same thing the rail is: a DESKTOP idiom.
             * WinUI and Mac Catalyst report Desktop; Android and iOS — phone or tablet —
             * do not, which matches the UA sniff exactly, iPad included. A landscape
             * phone now gets the mobile takeover, with its own working bottom nav.
             *
             * ★ It gates the PARK/RE-PRESENT guard below as well, deliberately. Parking
             * is documented narrow-only (#315), and that guard read the same raw `wide`.
             * If only the branch had changed, a landscape Android Account would park on
             * close and then be refused a re-present forever — a hidden live WebView per
             * open. One boolean drives both, so the two can never disagree. */
            // ★ review MAJOR-10: PLATFORM, not Idiom. DeviceInfo.Idiom is posture-dependent
            // — a Surface with the keyboard detached reports Tablet, and Mac Catalyst
            // reports Tablet under the default "Scaled to Match iPad" configuration — while
            // the shells' UA sniff sets data-desktop on BOTH regardless of posture. Gating
            // on Idiom would therefore hand a detached Surface the mobile branch while its
            // WebView still drew the desktop rail: the A9 symptom relocated, not removed.
            // Platform matches the sniff exactly and cannot drift with how the device is
            // held. It is also the lever every other platform test in this repo uses
            // (HomePage:692/:696/:2628, SpixiContentPage:932).
            bool railPane = wide && (DeviceInfo.Platform == DevicePlatform.WinUI
                                     || DeviceInfo.Platform == DevicePlatform.MacCatalyst);

            // iOS-46 route (a) (#315): NARROW mode keeps ONE warm SettingsPage across
            // opens — close parks it (hidden, WebView alive), a re-tap re-presents it
            // in place: no construction, no ~1.6MB shell reboot, no data re-flush =
            // the iOS-40 lag gone from the second open on. Scope guard: a parked page
            // is only re-presented while the window is still NARROW and it was built
            // non-pane — pane geometry (margins + setPaneMetrics pushed once at
            // onLoad) does not survive a breakpoint crossing, so any mode mismatch
            // disposes the parked instance and rebuilds fresh (the pre-#315 path).
            // ★ C3 (#546, loop r1): a tap while the warm Account page is still LOADING —
            // flip the in-flight preload to present-on-load instead of silently dropping
            // the tap (pushPageLoaded refuses a second target while one is staging).
            // Loop r1 MINOR-5: NOT in rail-pane geometry — the warm page was built narrow,
            // and a narrow page presented into the rail pane is the #315 mode-mismatch the
            // parked path already guards. There the claim is skipped; the warm op parks or
            // dies on its own and the pane path below builds fresh.
            bool railPaneNow = rightContent.IsVisible && (DeviceInfo.Platform == DevicePlatform.WinUI
                                                          || DeviceInfo.Platform == DevicePlatform.MacCatalyst);
            if (!railPaneNow && SpixiContentPage.claimWarmingOverlay<SettingsPage>())
            {
                return;
            }
            SpixiContentPage? parked = SpixiContentPage.getParkedOverlay();
            if (parked is SettingsPage parkedSettings)
            {
                if (!railPane && !parkedSettings.isPaneMode
                    && SpixiContentPage.representParkedOverlay(parkedSettings))
                {
                    return;
                }
                // #46 r1 NIT-2: a lock being up is why represent refused (fail-closed,
                // #230) — keep the warm instance for after the unlock instead of
                // sacrificing it to a fresh push the same lock gate will drop anyway.
                if (SpixiContentPage.hasModalOverlay())
                {
                    return;
                }
                // Mode mismatch / guard failure → never leave a second live instance
                // behind the fresh one.
                SpixiContentPage.disposeParkedOverlay();
            }

            if (railPane)
            {
                pushPageLoaded(new SettingsPage(true, leftPaneWidth - railWidthDip), 4000, "settings", -1,
                    null, new Thickness(railWidthDip, 0, 0, 0));
            }
            else
            {
                pushPageLoaded(new SettingsPage(), 4000, "settings", -1, null, default, true);   // parkOnClose (#315)
            }
        }

        // #263: no longer async — the old rightContent swap awaited FadeTo; the
        // overlay route stages/presents on its own thread machinery.
        /* ★★ #902 (the #46 loop over #897, MAJOR) — `fromConversation`.
         * #897 closed the conversation when the chats TAB is left. That anchors the rule to
         * the tab VERB, and a conversation can enter the detail column without one:
         * `onChat` never touches `currentTab`, and it has C#-side callers that run while the
         * user is on Wallet or Apps — contact details → Message / a shared-group row
         * (reached from Account → Contacts, which deliberately sends NO tab verb since L6),
         * and a notification tap (`App.startingScreen`). The tx detail then staged over that
         * conversation and its back button REVEALED it on the wallet tab — Damir's report,
         * by a second route.
         * So the wallet's own tap closes it too, wherever it came from. The ONE caller that
         * must not is the conversation itself: a payment card's "Details"
         * (SingleChatPage.onViewPayment) stacks the detail OVER the chat the user is in, and
         * back must return to it. That caller says so; nobody else can.
         * REVERSAL: drop the close and any conversation opened while currentTab != tab1 is
         * one tx tap + one back away from showing on the wallet tab. Drop the parameter and
         * a chat's Details button closes the chat it was tapped in. */
        public void onTransaction(byte[] txid, WebNavigatingEventArgs? e, bool fromConversation = false)
        {
            var activity = Node.activityStorage.getActivityById(txid, null, true);
            /* #902 r2: `activity.transaction` is nullable (WalletSentPage's W9(a) note says so),
             * and every use below dereferenced it — AFTER the sweeps had already closed the
             * conversation. A tap that cannot be shown must change nothing, so it is refused
             * here, above the first side effect, and `tx` is the one name used from here on. */
            Transaction? tx = activity?.transaction;
            if (activity == null || tx == null)
            {
                if (e != null)   // #902: the conversation caller passes null — this line NRE'd for it
                {
                    e.Cancel = true;
                }
                return;
            }

            // Unit 2 (#240): a tx detail renders in the detail region, UNDER an open
            // Account pane pinned to the same column — dismiss the pane first
            // (save-if-dirty through the shell) so the detail is actually visible.
            requestSettingsOverlayExit();
            closeContactDetailsOverlays();   // #247: same reasoning for the info pane
            closeFormPaneOverlays();         // Batch C: the tx detail takes the column
            if (!fromConversation)
            {
                closeChatOverlays();         // #902: …and so does a conversation it was not opened from (wide-only belt inside)
            }

            if (rightContent.IsVisible)
            {
                // #263 (Damir F5: "multipane tx tap does NOTHING"): the old rightContent
                // SWAP put WalletSentPage UNDER the #225 pinned overlays — an open
                // conversation is a stage pinned OVER col 1, so the detail landed
                // beneath it, invisible. Route through the SAME overlay machinery
                // everything else uses: pinned col 1, tag "txdetail" (a new tx tap
                // tag-replaces the previous detail). Constructed WITHOUT the home ref
                // → hideBackButton is never pushed → the shell keeps its back button,
                // whose ixian:dismiss pops the overlay (popPageAsync is overlay-aware)
                // and reveals what sat beneath: the empty detail pane, or — ONLY when the
                // detail was opened from a conversation's own payment card (#902,
                // fromConversation) — that conversation.
                // Live status holds: OnUpdateUI ticks the TOP overlay (Node.updateUILoop, every 2 s).
                /* ★★ #898 (Damir: "when you click on tx, it opens in right pane, no fade no
                 * flash no nothing — each other you open just changes instantly"): if a tx
                 * detail is ALREADY open, swap its transaction in place. No second page, no
                 * second WebView, no stage, no present, no close of the previous one — the
                 * shell re-renders from the new burst in one frame (#289 commits atomically).
                 * This is the path taken for every tap after the first, which is the one the
                 * report was about. The construct-and-present below is the FIRST open only. */
                foreach (SpixiContentPage open in SpixiContentPage.getOverlayPages())
                {
                    if (open is WalletSentPage detail)
                    {
                        detail.showTransaction(tx);
                        Utils.sendUiCommand(this, "selectTx", tx.getTxIdString());
                        return;
                    }
                }
                pushPageLoaded(new WalletSentPage(tx) { paneHosted = true }, 4000, "txdetail", 1,   // #903 r2: the pane says it is a pane
                    navKey: "txdetail:" + tx);   // ★★ V-19
                Utils.sendUiCommand(this, "selectTx", tx.getTxIdString());
                return;
            }

            Navigation.PushAsync(new WalletSentPage(tx), Config.defaultXamarinAnimations);
        }

        public void onChat(Address friend_address, WebNavigatingEventArgs? ev)
        {
            Friend? friend = FriendList.getFriend(friend_address);

            if (friend == null)
            {
                if (ev != null)
                {
                    ev.Cancel = true;
                }
                return;
            }

            fromChat = true;

            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (Utils.getChatPage(friend) != null)
                {
                    // Already open (overlay, pane or pushed) — also swallows double-clicks.
                    Logging.warn("Chat page for {0} already open.", friend.ToString());
                    Utils.sendUiCommand(this, "onChatShown");   // ★ #1093 (#46 r1 MINOR-1): it IS shown — release a held FAB picker now, not after the backstop
                    return;
                }

                // Unit 2 (#240): opening a conversation dismisses an open Account
                // pane (save-if-dirty through the shell) — both pin to the detail
                // column; stacking the chat OVER settings would leave a hidden pane
                // whose dirty edits SingleChatPage's back (popToRootAsync = close
                // ALL overlays) could later discard unsaved.
                requestSettingsOverlayExit();
                // #247: an open info pane belongs to the PREVIOUS conversation —
                // close it before the new chat stages (direct close is safe).
                // ★ S9 A3 #1179 (a): …except the desktop pane BESIDE the chat — it stays and reloads for the new peer once
                // the new conversation presents (followInfoPane), with no column motion.
                if (!keepInfoPaneForSwitch(friend))
                {
                    closeContactDetailsOverlays();
                }
                closeFormPaneOverlays();   // Batch C: the conversation takes the column
                closeTxDetailOverlays();   // #263: same — a new conversation covers col 1

                // #225: conversations open as OVERLAYS — loaded + painted off-screen,
                // then shown in place (wide window: pinned over the detail column,
                // narrow: full-screen). tag "chat" makes a new conversation REPLACE
                // the previous one only after it is visible → seamless switching,
                // nothing detaches, nothing can flicker.
                bool wide = rightContent.IsVisible;
                /* ★ #46 A4 (NIT) — THE TAP STAMP IS WRITTEN WHERE IT IS MEASURED.
                 * DEFECT: this write used to sit before `MainThread.BeginInvokeOnMainThread`,
                 * whose body returns early above when the chat is already open (and on the
                 * double-click it exists to swallow). The stamp then STRANDED — no
                 * SingleChatPage constructor consumed it — and stood until the NEXT
                 * construction, which read it as that open's tap→ctor latency and logged a
                 * wildly large, entirely false number.
                 * PREVENTS: a poisoned [CDPERF] tap number in the instrument the chat-open perf
                 * work reads. It is a measurement bug, not a user-visible one, which is exactly
                 * why it is dangerous: it is the number the fixes are steered by.
                 * REVERSAL: move it back above the marshal; every swallowed double-click then
                 * plants a stamp that the next real open reports as its own latency. */
                SingleChatPage.pendingTapTicks = System.Diagnostics.Stopwatch.GetTimestamp();   // ★ Session K [CDPERF]: the tap → constructor stamp (temporary)
                /* ★★ Session P — THE PRE-WARM (#780, docs/prewarm-chat-spec.md §3). A READY
                 * spare takes the tap: `attach` gives it the friend and runs onLoad, and
                 * SpixiContentPage presents the stage it already holds through the same
                 * overlay path (tag "chat", the same column rule, the same navKey). Any
                 * refusal falls through to today's construct-and-stage path UNCHANGED — the
                 * spare can never be the only way to open a conversation (spec §5 pin 6).
                 * The refusal word rides the `[CDPERF] chat attach spare=0 why=` stamp so a
                 * capture says which path each open took.
                 * ★ #1132 lever 5: a WARMING spare takes the tap too (attach at its own onload);
                 * one that never boots gives the tap back through onSpareClaimAbandoned. */
                string navKey = "chat:" + friend.walletAddress;
                string? spareRefusal = pushSpareChat(spare => spare.attach(friend, wide ? this : null), wide ? 1 : -1, navKey);
                if (spareRefusal == null)
                {
                    return;
                }
                SingleChatPage.cdperfAttach(false, "why=" + spareRefusal);
                // ★ Session K: revealDelayMs 0 — the conversation presents on its shell's own
                // `ixian:painted` (SingleChatPage.armPresentOnPainted), not on the 120 ms timer.
                pushPageLoaded(new SingleChatPage(friend, wide ? this : null), 4000, "chat", wide ? 1 : -1,
                    navKey: navKey,   // ★★ V-19: a second tap on the SAME row lets the load finish; a tap on another row wins
                    revealDelayMs: 0);
                // N49 (#370): the selectChat highlight rides onOverlayPresented now —
                // the push here was the A-1 fire-and-forget class (#362 logged it): a
                // staged page can be dropped before present, leaving a highlight on a
                // row whose conversation never opened. Same move as N24's selectApp.
            });
        }

        // Load the contact list
        // TODO: optimize this
        private void loadContacts()
        {
            List<Friend> friends;
            lock (FriendList.friends)
            {
                friends = new List<Friend>(FriendList.friends);
            }

            lock (refreshLock)
            {
                /* ★ #1166 P-03: the directory flush is ONE push too — `addContacts(json)`: the shell runs clearContacts
                 * itself, then the items (setAvatarFor · addContact · setChatMuted · setChatFavorite, an allowlist) in
                 * this order. It was 1 + 3N EvaluateJavaScript calls on every refresh tick. */
                ChatsBatch contactsBatch = new ChatsBatch();

                // Add contacts one-by-one
                foreach (Friend friend in friends)
                {
                    string str_online = "false";
                    if (PresenceDisplay.shownOnline(friend))   // ★ #1103: the displayed state, not Core's routing flag
                        str_online = "true";

                    string avatar = IxianHandler.localStorage.getAvatarPath(friend.walletAddress.ToString());
                    if (avatar == null)
                    {
                        avatar = "img/spixiavatar.png";

                        if (friend.type == FriendType.Group)
                        {
                            avatar = "img/spixi-group-avatar.png";
                        }
                    }
                    avatar = Utils.imageToDataUri(avatar);   // X1

                    /* ⚠ AUDIT MINOR: this is the CONTACTS DIRECTORY push, and home.html ignores
                     * its 5th argument outright (`addContact(..., _unread)`). The badge dial lives
                     * on the CHAT-LIST path — getFriendMessageHelper below, plus the live
                     * setContactStatus ticks — so this site keeps the original call rather than
                     * carrying a change that does nothing while reading like it does. */
                    /* ★ C17 / CO1 (Session AD): the row's RELATION and KIND, appended (new args
                     * LAST). relation = contactRelationFor (contact · pending · pending-in ·
                     * self · none), the ONE predicate the group roster and the member sheet
                     * already use; kind = group · bot · "" from the live friend. The shell used
                     * to infer "pending" from the chats list's "Request sent" row and "group"
                     * from an avatar sentinel, so a pending contact with no chat row got no
                     * badge and a group with a custom avatar and no messages was not a group. */
                    string relation = contactRelationFor(friend.walletAddress);
                    string contactKind = friend.bot ? "bot" : (friend.type == FriendType.Group ? "group" : "");
                    string contactAddr = friend.walletAddress.ToString();
                    // ★ #1166 P-04: the 3rd argument is "" for a photo (setAvatarFor went once, just before) — position kept.
                    contactsBatch.add("addContact", contactAddr, friend.nickname, avatarArg(contactAddr, avatar, contactsBatch), str_online, friend.getUnreadMessageCount().ToString(), relation, contactKind);
                    // ★ MUTE-UX: the row's muted state, additive — an older shell ignores it.
                    contactsBatch.add("setChatMuted", contactAddr,
                        SNotificationPrefs.isChatMuted(friend) ? "1" : "0");
                    // ★ CH4 (Session AD): the row's favorite state, same grammar, same site.
                    contactsBatch.add("setChatFavorite", contactAddr,
                        SChatPrefs.isFavorite(contactAddr) ? "1" : "0");
                }
                sendBatchOrRows("addContacts", contactsBatch, new[] { "clearContacts" }, Array.Empty<string>());   // ★ #1166 P-03: ONE push
            }
        }

        // CH5: does this chat carry an unread @-mention of my nick? No mention protocol
        // exists, so this is a TEXT HEURISTIC: scan the tail of the current channel for
        // unread incoming standard messages containing "@<nick>" (case-insensitive,
        // capped at 50). Groups/bots only — a 1:1 mention indicator would be noise.
        private bool hasUnreadMention(Friend friend)
        {
            if (!friend.bot && friend.type != FriendType.Group)
            {
                return false;
            }
            if (friend.getUnreadMessageCount() <= 0)
            {
                return false;
            }
            string nick = IxianHandler.localStorage.nickname;
            if (nick == null || nick == "")
            {
                return false;
            }
            var messages = friend.getMessages(friend.metaData.lastMessageChannel);
            if (messages == null)
            {
                return false;
            }
            int scanned = 0;
            for (int i = messages.Count - 1; i >= 0 && scanned < 50; i--, scanned++)
            {
                FriendMessage msg = messages[i];
                if (msg.localSender || msg.read)
                {
                    continue;
                }
                if (msg.type == FriendMessageType.standard
                    && msg.message.Contains("@" + nick, StringComparison.OrdinalIgnoreCase))
                {
                    return true;
                }
            }
            return false;
        }

        /* ★ CH6 (Session AD): the excerpt KIND, pushed BESIDE the localized excerpt.
         *
         * The chats row renders a glyph per kind (file · call · payment · app invite …).
         * Until this batch the shell derived the kind by REVERSE-MAPPING the localized
         * excerpt string against `*SL{}` carriers of every phrase this method can emit —
         * fourteen spans, a "You:" prefix strip, an ambiguity table, and a false-positive
         * class for a user who types "File". This method already KNOWS the kind: it is the
         * branch that picked the phrase. So the branch writes the kind and the row pushes
         * it as the ELEVENTH `addChat` argument (new args go LAST — never reorder).
         *
         * `FriendMessageHelper` lives in Ixian-Core and cannot carry the field, so the
         * kind rides an `out` beside the helper, the way `chat_kinds` rides the CH1 kind.
         * Both callers (updateChat, loadChats) take it; there is no kind-less overload,
         * so a new caller cannot push a row without its kind.
         *
         * The vocabulary is the shell's `chatlist-item` excerpt grammar:
         *   typing · request-sent · request · request-done · payment · app-invite ·
         *   file · call · call-missed · call-declined · connected · reaction · text
         * `request-sent` is the OUTGOING pending request (the M5 "Request sent" row and
         * the contacts-picker pending badge key on it); `request` is Core's own
         * "Contact Request" phrase. `connected` is the "You are now connected with {0}"
         * line, which every writer stores under the FIXED id `{ 1 }` (StreamProcessor
         * requestAdd/acceptAdd/acceptAddBot + the local accept in this file) — a
         * structural signal, not a text match. `text` is everything else; the shell
         * keeps only its locale-independent heuristics on it (a lone GIF URL). */
        private static bool isConnectedEventMessage(FriendMessage msg)
        {
            if (msg.type != FriendMessageType.standard
                || msg.id == null || msg.id.Length != 1 || msg.id[0] != 1)
            {
                return false;
            }
            /* ★ #46 loop (auditor A, MINOR-6): a peer chooses its message ids, and Core's
             * duplicate check only sees the LOADED window — so a peer message under id {1}
             * would have been typed `connected` and rendered as a system line in the action
             * colour. Belt: the text must also open with the connected template's fixed
             * prefix (the part before `{0}`) in the CURRENT dictionary — the same test the
             * shell's carrier made before this batch, so a language switch demotes an old
             * line to plain text exactly as it always did, never to a wrong glyph. */
            try
            {
                string template = SpixiLocalization._SL("global-friend-request-connected") ?? "";
                int slot = template.IndexOf("{0}", StringComparison.Ordinal);
                string prefix = slot > 0 ? template.Substring(0, slot).Trim() : "";
                if (prefix.Length > 0)
                {
                    return msg.message != null && msg.message.StartsWith(prefix, StringComparison.Ordinal);
                }
            }
            catch (Exception)
            {
            }
            return true;
        }

        /** ★ S10 F3 (#1254): the newest live row (ChatHeal.isLive) of a channel's loaded list, or null. */
        private static FriendMessage? newestLiveRow(Friend friend, int channel)
        {
            List<FriendMessage>? list = friend.getMessages(channel);
            if (list == null)
            {
                return null;
            }
            lock (list)
            {
                int at = ChatHeal.newestLive(list, m => ChatHeal.isLive(m.type, m.message), m => m.id, null);
                return at >= 0 ? list[at] : null;
            }
        }

        /** ★ S10 F3 (#1254): the live members of `row`'s photo group (SPhotoGroups.get = the same group id, same peer).
         *  ★ #46 r1 (M7): only S10FixRules.PhotoWindowRows rows on each side of `row` (members are sent together) and the walk
         *  stops at the group's stored count. The list is Core's in-memory channel list (Friend.getMessages reads the disk only
         *  when the channel is not cached yet — once; the excerpt's localSender path already asks the same list). */
        private static int livePhotoMembers(Friend friend, int channel, FriendMessage row)
        {
            List<FriendMessage>? list = friend.getMessages(channel);
            if (list == null || row.id == null)
            {
                return 0;
            }
            string peer = friend.walletAddress.ToString();
            string group = SPhotoGroups.get(peer, Crypto.hashToString(row.id));
            string gid = S10FixRules.groupIdOf(group);
            int want = SPhotoGroups.countOf(group);
            lock (list)
            {
                int anchor = S10FixRules.lastIndexOfId(list, row.id, m => m.id);
                return S10FixRules.livePhotoCount(list, gid,
                    m => m.type == FriendMessageType.fileHeader && m.id != null && ChatHeal.isLive(m.type, m.message),
                    m => S10FixRules.groupIdOf(SPhotoGroups.get(peer, Crypto.hashToString(m.id!))),
                    anchor, S10FixRules.PhotoWindowRows, want);
            }
        }

        private FriendMessageHelper? getFriendMessageHelper(Friend friend, out string excerptKind, out string excerptSender)
        {
            excerptKind = "text";
            excerptSender = "";   // #944: the group/bot-room tail's sender ("George: hi"); "" = no prefix
            FriendMessage? lastmsg = friend.metaData.lastMessage;

            if (lastmsg == null)
            {
                return null;
            }

            string str_online = "false";
            if (PresenceDisplay.shownOnline(friend))   // ★ #1103: the displayed state, not Core's routing flag
                str_online = "true";

            /* ★★★ ISSUE 2 (Damir on device, twice): "in chat it's a double check, in the
             * chats row it's still a clock — on restart still the same."
             *
             * ⚠ `friend.metaData.lastMessage` IS A SERIALIZED COPY — `Friend.setLastMessage`
             * does `new FriendMessage(msg.getBytes())` — and NOTHING refreshes it when a
             * reaction lands: `addReaction` never calls it. So the snapshot carries ZERO
             * reactions, the delivery question reads it and always answers false, and the
             * row falls through to the stale flags. It survives a restart because the
             * snapshot is what was persisted.
             *
             * The self-heal below already existed and already re-fetches the LIVE message —
             * it was simply gated on `!sent && !confirmed`, which skips exactly the case
             * that needs it. A localSender message now always resolves against the live
             * list before anything is derived from it. One `Find` on a list already in
             * memory, on a path that already re-runs every second. */
            if (lastmsg.localSender)
            {
                var msgs = friend.getMessages(friend.metaData.lastMessageChannel);
                var msg = friend.getMessage(friend.metaData.lastMessageChannel, lastmsg.id);
                if (msg != null)
                {
                    /* ★ ALWAYS take the live instance — it is the one that carries the
                     * reactions. The metaData copy is only re-persisted when a stored FLAG
                     * actually moved, so this does not add a write per tick. */
                    lastmsg = msg;
                    if (msg.sent != friend.metaData.lastMessage.sent
                        || msg.confirmed != friend.metaData.lastMessage.confirmed
                        || msg.read != friend.metaData.lastMessage.read
                        || msg.errorSending != friend.metaData.lastMessage.errorSending)
                    {
                        friend.metaData.setLastMessage(msg, friend.metaData.lastMessageChannel);
                        friend.saveMetaData();
                    }
                }
                else if (msgs == null
                            || (msgs.Count == 0 && !SThreads.any(friend)))
                {
                    if (friend.metaData.unreadMessageCount != 0)
                    {
                        lastmsg.sent = true;
                        friend.metaData.unreadMessageCount = 0;
                        friend.saveMetaData();
                    }
                    return null;
                }
            }

            /* ★ S10 F3 (#1254): a deleted PHOTO stayed as the row's "Photo". Core's delete recompute keeps a blanked fileHeader
             * row as lastMessage (Friend.cs:964-972 — `type != standard` passes it with empty text). The excerpt reads the
             * newest LIVE row of that channel instead (ChatHeal.isLive); none → the empty excerpt of a cleared chat. Display
             * only — the saved copy is replaced at the delete sites (CoreMessageWriter.clearDeletedLast). */
            bool s10Dead = false;
            if (lastmsg.type == FriendMessageType.fileHeader && !ChatHeal.isLive(lastmsg.type, lastmsg.message))
            {
                FriendMessage? liveRow = newestLiveRow(friend, friend.metaData.lastMessageChannel);
                if (liveRow != null)
                {
                    lastmsg = liveRow;
                }
                else
                {
                    s10Dead = true;
                }
            }

            // Generate the excerpt depending on message type
            string excerpt = lastmsg.message;
            /* ★ #1198 (session 6b): a REPLY travels as "> Name: quote\nbody" (ReplyQuote, the text-quote convention) —
             * the chats row shows the BODY, never the quote line. Shape only (ReplyQuote.stripForExcerpt: a quote line +
             * a non-empty body → the body; anything else unchanged), standard text only; the event kinds below replace
             * the excerpt anyway. The notification never carries text (NOTIF-2), so it needs nothing. */
            if (lastmsg.type == FriendMessageType.standard)
            {
                excerpt = ReplyQuote.stripForExcerpt(excerpt);
            }
            // ★ S8 (#1236): the row's excerpt is a REPLY's body (the same shape test stripForExcerpt makes)
            bool s8Reply = lastmsg.type == FriendMessageType.standard && ReplyQuote.looksLikeReply(lastmsg.message);
            /* ★ #1208 (session 7): a VOICE message never shows its marker line or its base64 here — an inline voice text
             * (VoiceCodec.tryPeekInline: the shape + bounds, no decode) reads "🎤 Voice message (0:12)" in the receiver's
             * language — not in a bot room (§7: the row there shows the plain first line, so the list keeps today's
             * excerpt). A voice FILE: the fileHeader branch below. */
            if (lastmsg.type == FriendMessageType.standard && VoiceCodec.rendersAsVoice(friend.bot)   // ★ #46 r1 §7: a bot room → today's excerpt
                && VoiceCodec.tryPeekInline(lastmsg.message, out int voiceMs))
            {
                excerpt = "🎤 " + VoiceCodec.lengthLabel(SpixiLocalization._SL("chat-voice-message-length"), voiceMs);   // ★ #46 r2: the localized template (cn / ja full-width)
            }
            else if (lastmsg.type == FriendMessageType.standard && VoiceCodec.tryPeekInline(lastmsg.message, out _))
            {
                excerpt = VoiceCodec.firstLine(lastmsg.message);   // ★ lead (#46 r1): a bot room shows the row's plain FIRST line — never the base64
            }
            bool skipSelfPrefix = false;   // #265: "You: No answer" reads wrong (see below)

            if (friend.state != FriendState.Approved)
            {
                if (friend.bot == false)
                {
                    excerpt = SpixiLocalization._SL("chat-waiting-for-response");
                    /* CH6: the OUTGOING pending request row (M5). The shell used to
                     * recognise it by the carrier text AND a direction guard on the
                     * status type (non-empty = a localSender tick type, xaml below) —
                     * the same condition, written once, here. An incoming unapproved
                     * fall-through (a follow-up before accept) stays plain text. */
                    if (lastmsg.localSender && lastmsg.type != FriendMessageType.voiceCallEnd)
                    {
                        excerptKind = "request-sent";
                    }
                }
            }
            else
            {
                if (s10Dead)
                {
                    excerpt = "";   // ★ S10 F3: every row of the channel is deleted — the cleared chat's empty excerpt
                    skipSelfPrefix = true;
                }
                else if (lastmsg.type == FriendMessageType.requestFunds)
                {
                    excerptKind = "payment";
                    if (lastmsg.localSender)
                    {
                        excerpt = SpixiLocalization._SL("index-excerpt-payment-request-sent");
                    }
                    else
                    {
                        excerpt = SpixiLocalization._SL("index-excerpt-payment-request-received");
                    }
                }
                else if (lastmsg.type == FriendMessageType.sentFunds)
                {
                    excerptKind = "payment";
                    if (lastmsg.localSender)
                    {
                        excerpt = SpixiLocalization._SL("index-excerpt-payment-sent");
                    }
                    else
                    {
                        excerpt = SpixiLocalization._SL("index-excerpt-payment-received");
                    }
                }
                else if (lastmsg.type == FriendMessageType.appSession)
                {
                    excerptKind = "app-invite";
                    if (lastmsg.localSender)
                    {
                        excerpt = SpixiLocalization._SL("chat-app-invite-sent");
                    }
                    else
                    {
                        excerpt = SpixiLocalization._SL("chat-app-invite-received");
                    }
                }
                else if (lastmsg.type == FriendMessageType.requestAdd)
                {
                    if (friend.approved)
                    {
                        // #273: a SETTLED event — never the Requests filter's key
                        excerpt = SpixiLocalization._SL("index-excerpt-contact-accepted");
                        excerptKind = "request-done";
                    }
                    else
                    {
                        excerpt = SpixiLocalization._SL("index-excerpt-contact-request");
                        excerptKind = "request";
                    }
                }
                else if (lastmsg.type == FriendMessageType.fileHeader)
                {
                    excerpt = SpixiLocalization._SL("index-excerpt-file");
                    excerptKind = "file";
                    /* ★ #1208: a voice FILE (the name rule + the size cap, as the chat row's V3) → "🎤 Voice message";
                     * kind "text" (the mic glyph is in the text — no paperclip beside it). */
                    if (VoiceCodec.rendersAsVoice(friend.bot)   // ★ #46 r1 §7: a bot room → today's "File"
                        && SharedItems.parseFileHeader(lastmsg.message, out string voiceName, out ulong voiceSize)
                        && VoiceCodec.isVoiceFileName(voiceName)
                        && ((voiceSize != 0 ? voiceSize : lastmsg.fileSize) <= (ulong)VoiceCodec.MaxOggBytes))   // 0 = unknown → voice
                    {
                        excerpt = "🎤 " + (SpixiLocalization._SL("chat-voice-message") ?? "Voice message");
                        excerptKind = "text";
                    }
                    /* ★ S9 A1 r1 (Damir pick, 🟡 NEW kind "photo"): a photo FILE (SharedItems.isImageName — the voice branch above
                     * wins) → "Photo", or "{n} photos" when the row is in a stored photo group of count > 1 (SPhotoGroups). */
                    else if (SharedItems.parseFileHeader(lastmsg.message, out string photoName, out _)
                        && SharedItems.isImageName(photoName))
                    {
                        /* ★ S10 F3 (#1254): "{n} photos" = the LIVE members of that group still in the list (a deleted member no
                         * longer counts); this row is live, so at least 1 → "Photo". */
                        int photoCount = lastmsg.id != null
                            && SPhotoGroups.countOf(SPhotoGroups.get(friend.walletAddress.ToString(), Crypto.hashToString(lastmsg.id))) > 1
                            ? Math.Max(1, livePhotoMembers(friend, friend.metaData.lastMessageChannel, lastmsg))
                            : 0;
                        excerpt = photoCount > 1
                            ? string.Format(SpixiLocalization._SL("index-excerpt-photos") ?? "{0} photos", photoCount)
                            : (SpixiLocalization._SL("index-excerpt-photo") ?? "Photo");
                        excerptKind = "photo";
                    }
                }
                else if (lastmsg.type == FriendMessageType.reaction)
                {
                    // CH8's lastMessage shape (Core handleMsgReaction writes a heart glyph
                    // as the text) — the row shows the reaction glyph + "Reacted", never
                    // the raw entity. The shell used to sniff a lone U+2764 for this.
                    excerptKind = "reaction";
                }
                else if (isConnectedEventMessage(lastmsg))
                {
                    excerptKind = "connected";
                }
                else if (lastmsg.type == FriendMessageType.voiceCall || lastmsg.type == FriendMessageType.voiceCallEnd)
                {
                    // #265 (Damir): the row said "Voice Call" for EVERY call — a missed
                    // call is the one you most need to see in the list. Derive the same
                    // way the chat bubble does (SingleChatPage:1616-1630): an EMPTY
                    // message on an ended/session-less call = never connected →
                    // "Missed call" (incoming) / "No answer" (outgoing). A duration
                    // means it connected → the plain call label.
                    excerpt = SpixiLocalization._SL("index-excerpt-voice-call");
                    excerptKind = "call";
                    // #572 ④: the row keys on the SAME evidence the bubble does, so a
                    // declined call cannot say "Missed call" in one place and not the other.
                    bool declinedLocally = VoIPManager.isDeclinedLocally(lastmsg);
                    bool declinedRemotely = VoIPManager.isDeclinedRemotely(lastmsg);   // ★ #1080 F11: the caller's row reads "Call declined" too
                    bool declinedAny = declinedLocally || declinedRemotely;   // ★ #1080 F11: either side turned it down
                    if ((lastmsg.message == "" || declinedAny)
                        && (lastmsg.type == FriendMessageType.voiceCallEnd || !VoIPManager.hasSession(lastmsg.id)))
                    {
                        excerpt = declinedAny
                            ? (SpixiLocalization._SL("chat-call-declined") ?? "Call declined")
                            : lastmsg.localSender
                            ? SpixiLocalization._SL("chat-call-no-answer")
                            : SpixiLocalization._SL("chat-call-missed");
                        // CH6: no-answer (outgoing) and missed (incoming) share one glyph
                        excerptKind = declinedAny ? "call-declined" : "call-missed";
                        // review NIT: "You: No answer" reads wrong — the label already
                        // says whose side it was. Skip the self-prefix for this one.
                        skipSelfPrefix = true;
                    }
                }

                /* ★ S8 (#1236): a stripped reply on a plain text row → kind `reply` (the shell's reply glyph + a visually
                 * hidden "Reply:" prefix); the excerpt stays the body; a room keeps its excerptSender below. A voice text is
                 * never reply-shaped (its first line is the marker), and every event kind above keeps its own. */
                if (s8Reply && excerptKind == "text" && lastmsg.type == FriendMessageType.standard)
                {
                    excerptKind = "reply";
                }

                /* ★ S9 A1 r1 (Damir pick): the CAPTION text of a photo group (its id == a captionId SPhotoGroups holds for this
                 * chat) → kind "photo" with the caption as the excerpt (the shell's photo glyph). */
                if (excerptKind == "text" && lastmsg.type == FriendMessageType.standard && lastmsg.id != null
                    && SPhotoGroups.isCaption(friend.walletAddress.ToString(), Crypto.hashToString(lastmsg.id),
                        lastmsg.localSender ? SPhotoGroups.FromMe : (lastmsg.senderAddress != null ? lastmsg.senderAddress.ToString() : friend.walletAddress.ToString())))   // ★ #46 r1 M-2: only a text of the photos' OWN sender
                {
                    excerptKind = "photo";
                }

                /* ★ #969 (Damir, dial (d)): in a ROOM an own tail no longer bakes the
                 * index-excerpt-self text prefix — it travels as the excerpt SENDER below
                 * ("You: hi", the same styled span as "George: hi"). 1:1 rows keep the old
                 * baked prefix (empty in most locales). */
                bool isRoomRow = friend.type == FriendType.Group || friend.bot;
                if (lastmsg.localSender && !skipSelfPrefix && !isRoomRow)
                {
                    excerpt = SpixiLocalization._SL("index-excerpt-self") + " " + excerpt;
                }

                /* ★ #944 (Damir 2026-09-24): in a GROUP or a BOT room the row said "hi there"
                 * with no hint of WHO wrote it — the row name is the room, not the person.
                 * Own messages in a room travel as the localized "You" (#969, Damir's dial
                 * (d)); every other member now travels
                 * as its own addChat argument, so the shell renders the styled
                 * c-excerpt__sender span instead of baking it into the text.
                 * ⚠ The same name the bubble shows: resolveExcerptSender mirrors
                 * SingleChatPage.resolveNick (message nick → room roster → contact list).
                 * An unresolvable sender travels as the ADDRESS and the shell shortens it
                 * (#211 — never a full base58 in an excerpt) — except in a BLIND room,
                 * where it travels as "" (no prefix; #946).
                 * ⚠ Event kinds keep their own sentence and get NO prefix: a request, the
                 * "connected" line. Typing overrides below and clears it. */
                if (isRoomRow
                    && excerptKind != "request" && excerptKind != "request-done" && excerptKind != "connected")
                {
                    if (!lastmsg.localSender)
                    {
                        excerptSender = resolveExcerptSender(friend, lastmsg);
                    }
                    else if (!skipSelfPrefix)
                    {
                        // #969: an own tail in a room reads "You: …" (localized; never the nick).
                        excerptSender = SpixiLocalization._SL("index-excerpt-you");
                    }
                }
                if (s10Dead)
                {
                    excerptSender = "";   // ★ S10 F3 (#1254): no sender before the empty excerpt of an all-deleted channel
                }
            }

            string? avatar = IxianHandler.localStorage.getAvatarPath(friend.walletAddress.ToString());
            if (avatar == null)
            {
                avatar = "img/spixiavatar.png";

                if (friend.type == FriendType.Group)
                {
                    avatar = "img/spixi-group-avatar.png";
                }
            }
            avatar = Utils.imageToDataUri(avatar);   // X1 (feeds both addChat pushes via the helper)

            string type = "";

            if (SAgentWork.rowOf(friend) is string work) { excerpt = work; excerptSender = ""; excerptKind = "working"; } else if (friend.isTyping)
            {
                excerpt = SpixiLocalization._SL("index-excerpt-typing");
                excerptSender = "";   // #944: the typing line is not the tail message — no sender prefix
                type = "typing";
                excerptKind = "typing";   // CH6: typing outranks every kind above (the shell's first test)
            }
            else if (lastmsg.localSender && lastmsg.type != FriendMessageType.voiceCallEnd)
            {
                /* ★★ L2 (#641) — THE CHATS ROW OBEYS THE SAME GROUP RULE AS THE BUBBLE.
                 *
                 * The first cut of this row forced `read = false` for a group at the CHAT
                 * push and left this derivation alone, so the same message could show a grey
                 * double check in the conversation and a GREEN one in the list beside it —
                 * on a tablet, both on screen at once. Core's `Friend.addReaction` does set
                 * the stored `read` when every member reports `seen:`, and `UIHelpers`
                 * refreshes both surfaces from the same event.
                 * ⚠ "Count the surfaces, not the fix" — the rule this row was written under,
                 * broken by the row itself. Groups only; a bot room is FriendType.Normal
                 * with `bot` true and never reports reads anyway. */
                bool isGroupRow = friend.type == FriendType.Group;
                /* ⚠ THE FIRST FIX FOR THIS ROW PATCHED ONLY HALF OF IT, and the
                 * break-my-verdict pass caught the other half. Re-routing `read` stopped the
                 * GREEN tick, but the chats row still read the STORED `confirmed`, which
                 * Core only sets at the full member count — so at one confirmed member the
                 * bubble showed a double check and the list beside it showed a single one.
                 * The derivation has to live wherever the answer is rendered, which is the
                 * whole point of "count the surfaces". */
                /* ★★ #647 round 4 — ONE HOME. This row asks the same method the bubble
                 * tick and the expiry ask: UIHelpers.anyOtherMemberHasMessage. Do not
                 * spell the rule out here and do not add a reaction key here.
                 * ⚠ This row passes `false` as the unreadable answer. It must not claim
                 * a delivery it cannot see. markGroupCopyFailed passes `true`, because a
                 * false red FAILED cannot be cleared. The two directions are deliberate.
                 * ⚠ The room test comes FIRST, so a 1:1 chat never calls the method. */
                if (lastmsg.errorSending)
                {
                    type = "failed";
                }
                else if (lastmsg.read && !isGroupRow)
                {
                    // ★ S8 (#1234): read receipts OFF → this row shows delivered, never read (reciprocal)
                    type = PrivacyRules.shownStatus(SPrivacyPrefs.readReceipts, "read");
                }
                else
                {
                    // ★ review N-1: computed only when the two cheap branches above miss —
                    // anyOtherMemberHasMessage takes a lock and walks reactions, and this
                    // helper runs per row per flush.
                    bool groupDelivered = isGroupRow && lastmsg.localSender
                        && (lastmsg.confirmed
                            || UIHelpers.anyOtherMemberHasMessage(friend, lastmsg, false));
                    if (lastmsg.confirmed || groupDelivered
                        || (isGroupRow && lastmsg.read))
                    {
                        type = "confirmed";
                    }
                    else if (lastmsg.sent)
                    {
                        type = "pending";
                    }
                    else
                    {
                        type = "default";
                    }
                }
            }

            // ★ THE BADGE DIAL: the TRUE count — see the addContact site. FriendMessageHelper
            // lives in Ixian-Core and cannot carry a muted flag, so the mute rides its own
            // additive `setChatMuted` push instead.
            /* ★ #719 (Damir's walk, 2026-08-30): a row with an unread badge and NO excerpt was
             * seen on BOTH sides of a contact request (the requester after accept; the
             * acceptor after the handshake). No branch above yields an empty excerpt for a
             * message with text, so the message itself must be empty — and this line says
             * which type wrote it. Diagnostic only: type, flags and lengths, never content. */
            // ★ review MINOR-5: CAPPED — this helper runs per row per flush (≈1 Hz with a
            // receipt storm on top), so one unapproved bot row could print thousands of
            // lines into the 5-file rolling log the other probes share. Twelve lines
            // answer #719's question; the cap resets with the process.
            if (string.IsNullOrEmpty(excerpt) && excerptDiagLogged < 12)
            {
                excerptDiagLogged++;
                Logging.info("[EXCERPTDIAG] empty excerpt: type={0} local={1} state={2} approved={3} unread={4} msgLen={5} id={6}",
                    lastmsg.type, lastmsg.localSender, friend.state, friend.approved, friend.metaData.unreadMessageCount,
                    lastmsg.message?.Length ?? -1, lastmsg.id != null ? Crypto.hashToString(lastmsg.id) : "null");
            }
            FriendMessageHelper helper_msg = new(friend.walletAddress.ToString(), friend.nickname, lastmsg.timestamp, avatar, str_online, excerpt, type, friend.metaData.unreadMessageCount);
            return helper_msg;
        }

        /* #944 — the name a group/bot-room excerpt shows for the tail's sender. The SAME
         * order SingleChatPage.resolveNick uses for the bubble, so the list and the
         * conversation never name one person two ways: the nick the message carries →
         * the room's roster → the local contact list → the address (the shell shortens
         * it, #211). An own message never reaches here (the caller skips localSender),
         * and a message from this wallet on another device returns "" rather than the
         * local nick: the caller names an own room tail with the localized "You" instead
         * (#969, index-excerpt-you). A BLIND room never returns an address. */
        private static string resolveExcerptSender(Friend friend, FriendMessage msg)
        {
            try
            {
                Address? addr = msg.senderAddress;
                if (addr != null && addr.SequenceEqual(IxianHandler.primaryWalletAddress))
                {
                    return "";
                }
                if (!string.IsNullOrEmpty(msg.senderNick))
                {
                    return msg.senderNick;
                }
                if (addr == null)
                {
                    return "";
                }
                var rosterNick = friend.users?.getUser(addr)?.getNick();
                if (!string.IsNullOrEmpty(rosterNick))
                {
                    return rosterNick;
                }
                var contact = FriendList.getFriend(addr);
                if (contact != null && !string.IsNullOrEmpty(contact.nickname))
                {
                    return contact.nickname;
                }
                /* ★ Session AF (#946, review E-1): a BLIND room never shows an address — the
                 * bubble's ladder renders "Hidden member" there (#369), and on the owner's
                 * device this address is the member's REAL one. Fails closed like CH8's
                 * reactor push: a room whose info has not arrived counts as blind. */
                if (Utils.hidesParticipants(friend))
                {
                    return "";
                }
                return addr.ToString();
            }
            catch (Exception e)
            {
                // A name is decoration — a failure must never cost the row.
                Logging.warn("resolveExcerptSender: {0}", e.GetType().Name);
                return "";
            }
        }

        /* ★ #1166 P-04 — the avatar of a row, ONCE per address per document. `avatar` is what Utils.imageToDataUri
         * returned for the row (a data URI, an "img/…" sentinel, or a raw-path fallback). A photo goes to the shell as
         * `setAvatarFor(address, dataUri)` — into the flush's batch when there is one, else as its own push (the raw
         * data: fast path) — the first time, and again only when it changed; a photo that went away sends
         * `setAvatarFor(address, "")`. The returned value is the row's avatar ARGUMENT: "" for a photo (the shell keys
         * the photo by address), the short non-data value otherwise (unchanged — the group sentinel still marks a group
         * for an old-exe fallback). An older shell has no setAvatarFor (unknown push → no-op) and shows the initials /
         * gradient until it is replaced; the shell and the exe ship together. */
        private string avatarArg(string address, string avatar, ChatsBatch? batch)
        {
            string arg = avatarLedger.rowArg(address, avatar, out string? push);
            if (push != null)
            {
                if (batch != null)
                {
                    batch.add("setAvatarFor", address, push);
                }
                else
                {
                    Utils.sendUiCommand(this, "setAvatarFor", address, push);
                }
            }
            return arg;
        }

        /* ★ #1166 P-03 — a full flush in ONE push (the #801 batch transport, `addMessages` grammar): `cmd(json)` where
         * json = { "strs": [], "items": [ { "f", "a" } ] } (ChatsBatch). The shell runs `before` itself, dispatches each
         * item to the SAME handler the per-row transport called (an allowlist), then `after` — so one EvaluateJavaScript
         * call replaces 2 + N (chats) / 1 + 3N (contacts). If the JSON cannot be built, the rows go the old way, one push
         * each, wrapped in the same `before` / `after` pushes (the flush is never lost). Log: the exception TYPE only. */
        private void sendBatchOrRows(string cmd, ChatsBatch batch, string[] before, string[] after)
        {
            string? json = null;
            try
            {
                json = batch.toJson();
            }
            catch (Exception ex)
            {
                Logging.warn("[CHATS] batch fallback: " + ex.GetType().Name);
            }
            if (json != null)
            {
                Utils.sendUiCommand(this, cmd, json);
                return;
            }
            foreach (string b in before)
            {
                Utils.sendUiCommand(this, b);
            }
            foreach (var item in batch.Items)
            {
                Utils.sendUiCommand(this, item.Key, item.Value!);
            }
            foreach (string a in after)
            {
                Utils.sendUiCommand(this, a);
            }
        }

        /* ★ #1166 r1 (C-M1): `typingEdge` = this push is a typing START or END edge (UIHelpers.refreshChatRowLive), not a
         * message event. It rides as addChat's 14th argument ("1" / ""), LAST, so no position moves; the shell never lets a
         * typing edge resurrect a deleted / hidden row (the END edge carries the normal tail, so the kind alone cannot say). */
        public void updateChat(Friend friend, bool typingEdge = false)
        {
            lock (refreshLock)
            {
                // ★ #1166 r1 (C-N1): a leaving group / bot is not a chat row — the same skip loadChats makes
                if (friend.pendingDeletion)
                {
                    return;
                }
                var fmh = getFriendMessageHelper(friend, out string excerptKind, out string excerptSender);
                if (fmh == null)
                {
                    return;
                }

                // CH2: an incoming contact request goes to the REQUESTS feed, not a chat row —
                // mirror loadChats here so a LONE updateChat (a message event, e.g. the arriving
                // requestAdd) doesn't briefly render the request as a normal, button-less,
                // tappable chat row (Damir F5: a half-second window where tapping the row acted
                // on the request). addRequest is a lone push — the FE upserts + re-renders.
                var lm = friend.metaData.lastMessage;
                if (!friend.approved && lm != null && lm.type == FriendMessageType.requestAdd && !lm.localSender)
                {
                    Utils.sendUiCommand(this, "addRequest", fmh.walletAddress, fmh.nickname, avatarArg(fmh.walletAddress, fmh.avatar, null), fmh.timestamp.ToString());   // ★ #1166 P-04
                    return;
                }

                // CH1: trailing chat kind (group/bot/1:1) · CH5: unread @-mention flag ·
                // CH6: the excerpt kind · #944: the excerpt sender. New args go LAST — never reorder.
                // ★ #1166 P-04: the 4th argument is "" for a photo (setAvatarFor went once, before it) — the position is kept.
                SAgentChat.noteRow(friend, fmh.walletAddress); SAgentChat.sendUiCommand(this, "addChat", fmh.walletAddress, fmh.nickname, fmh.timestamp.ToString(), avatarArg(fmh.walletAddress, fmh.avatar, null), fmh.onlineString, fmh.excerpt, fmh.type, fmh.unreadCount.ToString(), friend.bot ? "bot" : (friend.type == FriendType.Group ? "group" : ""), hasUnreadMention(friend).ToString(), excerptKind, excerptSender, SReactionFlags.has(fmh.walletAddress).ToString(), typingEdge ? "1" : "");   // ★ #1148 (4): 13th arg, the reaction heart (🟡; an older shell ignores it) · ★ #1166 r1: 14th, the typing-edge marker
            }
        }

        // CH8: a counterpart reacted — push a structured reaction excerpt to the chats
        // list (reactions never become lastMessage, so addChat can't carry this).
        public void updateChatReaction(Friend friend, Address reactor_address, string reaction)
        {
            if (reactor_address == null
                || IxianHandler.getWalletStorage().isMyAddress(reactor_address))
            {
                return;
            }

            lock (refreshLock)
            {
                string nick = friend.nickname;
                // ★ CH8 (Session AD): the reactor's ADDRESS, appended (new args LAST) so the
                // shell can fall back to its truncated form when no nick resolves — the
                // chat bubbles' nameless-sender treatment (#194). NEVER for a blind room.
                string reactor = "";
                if (friend.bot || friend.type == FriendType.Group)
                {
                    // the NICK is what a room shows on every bubble, blind or not (the roster
                    // hides ADDRESSES, not names) — #46 loop auditor A MINOR-2: the first cut
                    // gated the nick with the address and every room lost its names until
                    // botInfo arrived (hidesParticipants fails closed on a null botInfo)
                    nick = "";
                    if (friend.users.hasUser(reactor_address) && friend.users.getUser(reactor_address).getNick() != "")
                    {
                        nick = friend.users.getUser(reactor_address).getNick();
                    }
                    else
                    {
                        // CH8: a member who is also a CONTACT has a nick this device knows
                        Friend? asContact = FriendList.getFriend(reactor_address);
                        if (asContact != null && !string.IsNullOrEmpty(asContact.nickname))
                        {
                            nick = asContact.nickname;
                        }
                    }
                    // only the ADDRESS is withheld in a blind room
                    if (!Utils.hidesParticipants(friend))
                    {
                        reactor = reactor_address.ToString();
                    }
                }

                Utils.sendUiCommand(this, "addChatReaction", friend.walletAddress.ToString(), nick, reaction, Clock.getTimestamp().ToString(), reactor);
            }
        }

        /* ★★ #565 ② — THE OWED CAPTURE: contacts appear only on the 3rd restart after a
         * restore, and BOTH earlier captures (#571 ②) ended before the chat list flushed.
         * This is the window that decides it, and it prints the three numbers that split
         * the three candidate layers apart:
         *   · Acc files on disk = 0  → the RESTORE did not land the tree (ours, #565)
         *   · Acc files > 0 but friends = 0 → LocalStorage.readAccountFile did not read
         *     it back on this boot (core — a BE row, not ours to patch)
         *   · friends > 0 but rows = 0 → the FLUSH dropped them (ours, this method)
         * Gate note: counts and one boolean. No address, no nickname, no filename. */
        static int restoreDiagRuns = 0;

        private static int accFileCount()
        {
            try
            {
                string acc = Path.Combine(Config.spixiUserFolder, "Acc");
                return Directory.Exists(acc) ? Directory.GetFiles(acc, "*", SearchOption.AllDirectories).Length : -1;
            }
            catch (Exception)
            {
                return -2;   // unreadable — distinct from "absent" (-1) and from "empty" (0)
            }
        }

        /* ★ Session M [CDPERF] — TEMPORARY, and it answers ONE question the chat-open
         * numbers left open (#764): the chats list flushes ~60 rows as ~60 separate
         * EvaluateJavaScriptAsync calls, and nobody has measured what that costs on the C#
         * side. The shell's own probe already stamps `flush` and `done` (home.html
         * probeMark) — those are when the FIRST push is executed and when the done verb
         * lands, i.e. the renderer's view. This is the DISPATCHER's view of the same
         * window, and the pair is what separates "C# is slow to emit" from "the renderer is
         * slow to execute" — the exact split that decided the chat-open route.
         * Fixed words + integers only (the handover-gate log rule). One line per flush, and
         * only for the boot window: a 1 Hz updateScreen would otherwise bury the evidence,
         * which is the mistake [RESTOREDIAG] above was written to avoid.
         * ⚠ RETIRE WITH THE [CDPERF] SET (handoff §2 ⑬) — one grep for CDPERF. */
        private int cdChatsRuns = 0;

        private void loadChats()
        {
            List<Friend> friends;
            lock (FriendList.friends)
            {
                friends = new List<Friend>(FriendList.friends);
            }

            /* The first runs after process start are the boot window; an EMPTY roster is
             * always worth a line, however late it happens. Everything else is silent, so
             * a long session does not bury the evidence. */
            bool diag = restoreDiagRuns < 8 || friends.Count == 0;
            if (diag)
            {
                restoreDiagRuns++;
                Logging.info("[RESTOREDIAG] loadChats run {0}: friends={1} accFiles={2}", restoreDiagRuns, friends.Count, accFileCount());
            }

            lock (refreshLock)
            {
                // Check if there are any changes from last time first
                int unread = 0;
                foreach (Friend friend in friends)
                {
                    // ★ CH4 (Session AD): a MUTED chat does not count toward the badge —
                    // the shell's own total already skipped it (chats-shell.js), so the
                    // two badges disagreed on every muted 1:1 with unread messages. The
                    // predicate is SNotificationPrefs.isChatMuted, the one the settings and
                    // conversation sites also use through SChatPrefs.unreadTotalForBadge.
                    // The #572 heal below still runs for a muted friend: it repairs the
                    // STORED count, which the row and the chip read regardless of mute.
                    // pendingDeletion is skipped like unreadTotalForBadge skips it (loop A-8):
                    // a leaving bot is not a chat row and must not feed the badge either
                    bool mutedForBadge = friend.pendingDeletion || SNotificationPrefs.isChatMuted(friend);
                    // #572 ①: heal the stale count BEFORE it is read, so the same flush
                    // that hides the row also stops feeding the indicator.
                    healOutgoingRequestUnread(friend);
                    int umc = friend.getUnreadMessageCount();
                    if (mutedForBadge)
                    {
                        continue;
                    }
                    if (umc > 0)
                    {
                        unread += umc;
                    }
                }

                if (unread > 0)
                {
                    Utils.sendUiCommand(this, "setUnreadIndicator", unread.ToString());
                }
                else
                {
                    Utils.sendUiCommand(this, "setUnreadIndicator", "0");
                }

                long cdFlushTicks = System.Diagnostics.Stopwatch.GetTimestamp();   // ★ Session M [CDPERF] (temporary)
                /* ★ #1166 P-03: the whole flush is ONE push now — `addChats(json)`. The shell runs clearChats ·
                 * clearRequests itself, then every item below through the SAME handlers (addChat · addRequest ·
                 * setAvatarFor, an allowlist), then clearChatsDone — the old order, in one EvaluateJavaScript call
                 * instead of 2 + N + M + 1 (#801, the chat history's B1 + B3). CH2: the requests feed is still cleared
                 * within the same flush, so the done render paints chats + requests together. */
                ChatsBatch chatsBatch = new ChatsBatch();

                // Prepare a list of message helpers, to facilitate sorting and communication with the UI
                List<FriendMessageHelper> helper_msgs = new List<FriendMessageHelper>();
                // CH2: incoming contact requests (their requestAdd, not yet approved) → requests feed
                List<FriendMessageHelper> request_msgs = new List<FriendMessageHelper>();
                // CH1: chat kind per wallet address (FriendMessageHelper lives in Ixian-Core — no new field)
                Dictionary<string, string> chat_kinds = new Dictionary<string, string>();
                // CH5: unread @-mention flag per wallet address
                Dictionary<string, bool> mention_flags = new Dictionary<string, bool>();
                // CH6: excerpt kind per wallet address (same reason as chat_kinds)
                Dictionary<string, string> excerpt_kinds = new Dictionary<string, string>();
                // #944: excerpt sender per wallet address (same reason as chat_kinds)
                Dictionary<string, string> excerpt_senders = new Dictionary<string, string>();

                foreach (Friend friend in friends)
                {
                    if (friend.pendingDeletion)
                    {
                        continue;
                    }

                    var helper_msg = getFriendMessageHelper(friend, out string excerptKind, out string excerptSender);
                    if (helper_msg == null)
                    {
                        continue;
                    }

                    // CH2: an INCOMING contact request (they sent a requestAdd, I haven't approved)
                    // goes to the requests feed with Accept/Decline — NOT the chat list. Detected
                    // from the last message (their requestAdd, !localSender); an OUTGOING request I
                    // sent (localSender) stays a normal "waiting for response" chat row.
                    // NOTE (graceful degrade): this keys on the LAST message being the requestAdd —
                    // if an unapproved friend sends a follow-up before I accept, they fall through to
                    // the chat list; opening that row still offers the legacy in-chat Accept/Decline.
                    var lm = friend.metaData.lastMessage;
                    if (!friend.approved && lm != null && lm.type == FriendMessageType.requestAdd && !lm.localSender)
                    {
                        request_msgs.Add(helper_msg);
                        continue;
                    }

                    helper_msgs.Add(helper_msg); SAgentChat.noteRow(friend, helper_msg.walletAddress);
                    chat_kinds[helper_msg.walletAddress] = friend.bot ? "bot" : (friend.type == FriendType.Group ? "group" : "");
                    mention_flags[helper_msg.walletAddress] = hasUnreadMention(friend);
                    excerpt_kinds[helper_msg.walletAddress] = excerptKind;
                    excerpt_senders[helper_msg.walletAddress] = excerptSender;
                }

                // Sort the helper messages
                List<FriendMessageHelper> sorted_msgs = helper_msgs.OrderByDescending(x => x.timestamp).ToList();
                int chatRowsPushed = sorted_msgs.Count;
                int requestRowsPushed = request_msgs.Count;

                // Add the messages visually
                foreach (FriendMessageHelper helper_msg in sorted_msgs)
                {
                    // CH1: trailing chat kind · CH5: mention flag · CH6: excerpt kind · #944: excerpt sender · #1148 (4): reaction heart. New args go LAST — never reorder.
                    // ★ #1166 P-03 / P-04: into the batch; the 4th argument is "" for a photo (its setAvatarFor item goes just before, once per document).
                    chatsBatch.add("addChat", helper_msg.walletAddress, helper_msg.nickname, helper_msg.timestamp.ToString(), avatarArg(helper_msg.walletAddress, helper_msg.avatar, chatsBatch), helper_msg.onlineString, helper_msg.excerpt, helper_msg.type, helper_msg.unreadCount.ToString(), chat_kinds[helper_msg.walletAddress], mention_flags[helper_msg.walletAddress].ToString(), excerpt_kinds[helper_msg.walletAddress], excerpt_senders[helper_msg.walletAddress], SReactionFlags.has(helper_msg.walletAddress).ToString()); SAgentChat.extendRow(chatsBatch, helper_msg.walletAddress);   // ★ #1148 (4): 13th arg, the reaction heart
                }

                // CH2: incoming contact requests (newest first) — the FE renders these as
                // Accept/Decline request cards + drives the Requests filter chip.
                foreach (FriendMessageHelper rm in request_msgs.OrderByDescending(x => x.timestamp))
                {
                    chatsBatch.add("addRequest", rm.walletAddress, rm.nickname, avatarArg(rm.walletAddress, rm.avatar, chatsBatch), rm.timestamp.ToString());   // ★ #1166 P-03 / P-04
                }

                // Clear the lists so they will be collected by the GC
                helper_msgs = null;
                request_msgs = null;
                sorted_msgs = null;
                chat_kinds = null;
                mention_flags = null;

                if (diag)
                {
                    Logging.info("[RESTOREDIAG] loadChats flushed: chats={0} requests={1} unread={2}", chatRowsPushed, requestRowsPushed, unread);
                }
                sendBatchOrRows("addChats", chatsBatch, new[] { "clearChats", "clearRequests" }, new[] { "clearChatsDone" });   // ★ #1166 P-03: ONE push
                if (cdChatsRuns < 4)
                {
                    cdChatsRuns++;
                    /* Elapsed from the top of the flush block, so it covers every row push
                     * AND the done verb — the same window the shell's flush→done pair
                     * covers, measured from the other end. */
                    Logging.info("[CDPERF] chats flush rows=" + chatRowsPushed + " reqs=" + requestRowsPushed
                        + " dispatch=" + (long)System.Diagnostics.Stopwatch.GetElapsedTime(cdFlushTicks).TotalMilliseconds + "ms");
                }
                rearmChatSpareAfterDrop();   // ★ perfb1 P-11: before trigger B, so a taken re-arm schedules it again
                warmAccountAfterFirstPaint();
                warmChatSpareAfterFirstPaint();
            }
        }

        /* ★ Batch C (#546) C3 — #533 ②: ACCOUNT WARM-BOOT AFTER FIRST PAINT. Once the
         * chats list has flushed for the first time (clearChatsDone), pre-create the
         * SettingsPage into the PARKED slot (#315) — hidden, loaded, its data pushed —
         * so the first Account tap is the instant representParkedOverlay path. NEVER
         * at boot: the delay is what keeps the boot cost at zero (the chats list wins
         * the CPU; this runs once, a beat later). Narrow (non-rail) mode only — the rail
         * pane builds a pane-geometry page that a park cannot re-present (#315 scope
         * guard). Fail-closed in warmParkedOverlay (lock up, preload in flight, a parked
         * page already there → nothing happens). Node.onLowMemory still disposes the
         * parked page under real pressure (#315 kept). */
        private bool accountWarmed = false;
        /* ★ perfb1 #46 r2 R2-4: true = the gated foreground refusal below released the latch. A quiet resume has no chats
         * flush, so HomePage.onResume asks the warm again once (main thread, like the refusal). Never set with the gate off. */
        private bool accountWarmRetryOnResume = false;
        private void warmAccountAfterFirstPaint()
        {
            if (accountWarmed)
            {
                return;
            }
            accountWarmed = true;
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                try
                {
                    await Task.Delay(900);   // let the first list paint and its images settle
                    bool wide = rightContent.IsVisible;
                    bool railPane = wide && (DeviceInfo.Platform == DevicePlatform.WinUI
                                             || DeviceInfo.Platform == DevicePlatform.MacCatalyst);
                    if (railPane)
                    {
                        return;
                    }
                    /* ★ perfb1 P-12 (WarmOnIdle): on Android the Account boot also waits until WarmIdleRules.QuietMs
                     * without a touch AND WarmIdleRules.StaggerMs after the last hidden boot (the chat spare's, #46 r1 A-1)
                     * — each wait the remaining time, one waiter (accountWarmed), nothing after stop(). 0 on every other
                     * platform and with the switch OFF → the 900 ms above, unchanged. warmParkedOverlay then keeps every
                     * refusal. */
                    for (long idleWaitMs = SpixiContentPage.inputIdleWaitMs(); idleWaitMs > 0; idleWaitMs = SpixiContentPage.inputIdleWaitMs())
                    {
                        await Task.Delay((int)idleWaitMs);
                        if (!running)
                        {
                            return;
                        }
                    }
                    /* ★ #46 r1 A-6 (gate on only): "no touch for QuietMs" is also true when the user LEFT the app — no boot
                     * in the background; the latch is released so the next chats flush asks again. Then (A-1) the boot is
                     * stamped in this same main-thread turn as the gate's 0 (no await between), so the spare staggers. */
                    if (!WarmIdleRules.bootsAfterWait(SpixiContentPage.inputIdleGates(), running, App.isInForeground))
                    {
                        accountWarmed = false;
                        accountWarmRetryOnResume = true;
                        return;
                    }
                    // ★ #46 r2 R2-6: stamped BEFORE warmParkedOverlay's refusals — a refused warm can delay the spare by up to 900 ms, once (one stamp per trigger)
                    SpixiContentPage.markHiddenBoot();
                    if (!warmParkedOverlay(new SettingsPage()))
                    {
                        Logging.info("account warm-boot skipped (guard)");
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("account warm-boot failed: " + ex.GetType().Name);
                }
            });
        }

        /* ═══ ★★ Session P — THE PRE-WARM's TWO TRIGGERS (#780, docs/prewarm-chat-spec.md §2) ═══
         *
         * A: after a conversation closes and none remains (onOverlayClosed, above) — posted
         *    350 ms later, on the main thread: "idle after the close settles", never
         *    synchronously on the close. The `chats-after-close` frame probe (#799) measures
         *    the same 600 ms window; if its drop count rises with the spare, this delay is
         *    the dial (or gate the warm on the list being idle — spec §4 row 1).
         * B: once, after the chats list has flushed for the first time (clearChatsDone) —
         *    1800 ms later, AFTER the Account warm (900 ms) has had its load, so two WebViews
         *    never boot on top of the first list paint.
         * Both run through ONE gate, `warmSpareChat` (SpixiContentPage), which refuses when
         * a spare exists, a lock is up, a conversation is open or staging, or this page is
         * not the host at the top of the stack. A refused warm costs nothing; the next close
         * asks again. `hasSpareChat` is asked first so a page is never constructed for a
         * spare that already exists (warmSpareChat's post-construction refusals — no content,
         * a lost race — do construct and Dispose; both are logged). */
        /* ⚠ 2026-09-06: this is the SHIPPED value. The 1200 ms probe experiment is superseded —
         * moving the warm does not remove the resident hidden WebView, and that is what the app
         * now feels (Account -> Backup, chat info, list scrolling). See CHAT_SPARE_ENABLED. */
        /* ★ #1147 (4) (walk #1146: 12 of 37 Android opens `attach spare=0 why=none` — a quick re-open inside the 350 ms found
         * no spare at all): 0 = "warm at once" (Damir). Still POSTED — Task.Delay(0).ContinueWith runs on the pool and
         * BeginInvokeOnMainThread queues the warm behind the close turn (the old WebView is already disposed; never inside
         * the close). A re-open in the warm window claims the WARMING spare (lever 5); chats-after-close watches the cost. */
        private const int CHAT_SPARE_WARM_AFTER_CLOSE_MS = 0;
        private const int CHAT_SPARE_WARM_AFTER_FIRST_PAINT_MS = 1800;
        private bool chatSpareFirstWarmScheduled = false;

        private void warmChatSpareAfterFirstPaint()
        {
            if (chatSpareFirstWarmScheduled)
            {
                return;
            }
            chatSpareFirstWarmScheduled = true;
            scheduleChatSpareWarm(CHAT_SPARE_WARM_AFTER_FIRST_PAINT_MS);
        }

        /* ★ perfb1 P-11 (SpixiFlags.SpareRearm, default ON): after a drop that re-arms (sleep · theme · language · reload ·
         * devmode — SpareRearmRules) the next chats flush releases trigger B's one-shot latch, so the +1800 ms warm runs
         * again through the same funnel (every refusal kept; on Android behind the idle gate). Never while a lock is up or
         * staging, never in the background (#46 r1 A-3 / S-6); `stop` cancels it. Switch OFF: takeSpareRearm is always
         * false → the old path. True = taken (the latch is released); the pending re-arm is taken under SpixiContentPage's
         * preload lock, so only ONE caller wins it. */
        private bool rearmChatSpareAfterDrop()
        {
            if (SpixiContentPage.takeSpareRearm(appLockUp()))
            {
                chatSpareFirstWarmScheduled = false;
                return true;
            }
            return false;
        }

        /* ★ perfb1 P-11 (SpareRearm): App.OnResume calls this on the NavigationPage's CurrentPage when the resume does NOT
         * lock (App.xaml.cs:1317–1322); HomePage is that page while home is on screen (overlays live outside the stack,
         * #225). A quiet resume has no chats flush, so a pending re-arm is taken HERE and trigger B is scheduled at once:
         * resume + 1800 ms through the same funnel. A locked resume never reaches here — the 2 s tick takes it after the
         * unlock (askSpareRearmFlush in updateScreen). */
        public override void onResume()
        {
            base.onResume();
            if (rearmChatSpareAfterDrop())
            {
                warmChatSpareAfterFirstPaint();
            }
            /* ★ #46 r2 R2-4: the Account warm was refused in the background (gate on only) — ask it again here, once, through
             * the same method: its latch (no second SettingsPage), its 900 ms, the gate, the foreground test and the stamp. */
            if (accountWarmRetryOnResume)
            {
                accountWarmRetryOnResume = false;
                warmAccountAfterFirstPaint();
            }
        }

        /** An app lock is up, staging or being presented (App.isAppLockActive; the in-place lock is checked by
         *  SpixiContentPage itself). A plain bool read — safe on the 2 s tick's pool thread. */
        private static bool appLockUp()
        {
            return Microsoft.Maui.Controls.Application.Current is App app && app.isAppLockActive;
        }

        /* ★ perfb1 P-12: the quiet time passed — re-enter the spare funnel at warmChatSpareNow (every check again);
         * nothing runs after stop(). */
        protected override void onSpareIdleRecheck()
        {
            if (!running)
            {
                return;
            }
            warmChatSpareNow();
        }

        /* ★★ DIAL — the pre-warm's on/off switch, and the ONE place either trigger can be
         * stopped. BOTH triggers funnel through this method, so the flag disables the whole
         * of #800 without touching a guard, a log line or a pin. It is deliberately SILENT:
         * a new `why=` stamp would break the log-set pin and the security gate's line count.
         * The signal is the ABSENCE of `chat warm start` and of `attach spare=1`.
         *
         * MEASURED, 2026-09-06, Motorola, Release + dev-coexist, heavy seed (53 chats),
         * four `dumpsys meminfo` readings PAIRED inside one process — the cross-build
         * comparison was discarded because the same build drifted 58 MB between two reads:
         *     WebViews 3 (no spare) : TOTAL PSS 292 844 / 305 522 KB
         *     WebViews 4 (spare)    : TOTAL PSS 312 588 / 316 496 KB
         *   paired cost  = +19.7 MB and +11.0 MB PSS  ->  ~15 MB, about 5% of the app.
         * The ordering tracks the WebView count, not elapsed time: the second no-spare read
         * came AFTER the first spare read and was lower. Within-condition spread 12.7 MB, so
         * the effect is at the edge of the noise and the honest figure is a RANGE.
         * Buys, same device, same day: `attach spare=1 tap=0ms` on 10/10 opens, and
         * `chat present t=` 300/409 ms -> 113/152 ms (67 ms best). 15 MB for that is the
         * trade Damir took (#802). Flip to `false` to un-take it in one token.
         *
         * ⚠ This flag does NOT touch the batch transport (#801), which has no resident cost.
         * ⚠ It is also NOT the cure for the Account -> Password/Backup/Download stutter, and
         *   ★ Session Q (#804) is what cured it — by DELETING those three page pushes, not by
         *   pre-warming them. Backup, Downloads and Change password now render as sublevels
         *   inside the already-open settings WebView, exactly like How-to-use and About, which
         *   were always smooth. A current shell no longer opens any of the three pages, so the
         *   plan this paragraph used to record — "point this same pre-warm at those three
         *   shells" — would now cost about 45 MB of resident WebView for surfaces nothing can
         *   reach. It is deleted rather than annotated, because a stale plan in a docblock is
         *   an instruction (#772).
         *   The jank itself PREDATED this branch (proven on a stashed baseline build, same
         *   seed) and its mechanism is recorded in DECISIONS #803: three cold 130-230 ms
         *   Chromium boots on the main thread, in-process, with no renderer processes on this
         *   device. The three `pushPageLoaded` sites survive as the no-cap fallback, in
         *   SettingsPage.onNavigating's `ixian:encpass`, `ixian:backup` and `ixian:downloads`
         *   branches. Cited by BRANCH, not by line: the older `SettingsPage:383/489/501` was
         *   exact when written, and #804's own comment insertions moved it twice inside one
         *   session. A line number is an anchor only while nothing above it grows (#773). */
        private const bool CHAT_SPARE_ENABLED = true;

        private void scheduleChatSpareWarm(int delayMs)
        {
            if (!CHAT_SPARE_ENABLED)
            {
                return;
            }
            Task.Delay(delayMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(warmChatSpareNow));
        }

        private void warmChatSpareNow()
        {
            try
            {
                if (SpixiContentPage.hasSpareChat())
                {
                    return;   // silent by design: a spare is READY or warming, nothing to do
                }
                if (!running || !App.isInForeground)
                {
                    /* ★ Session P (#802 r12): RE-ARM trigger B. On WinUI OnSleep fires on window
                     * DEACTIVATION (#507), so a user who alt-tabs during the first 1.8 s would
                     * otherwise spend the one-shot on a refusal and never get a spare until a
                     * conversation closed. THIS refusal re-arms; the next clearChatsDone then
                     * schedules again. Bounded: one Task.Delay + one log per flush while
                     * backgrounded, no page constructed, and `stop()` clears `running` BEFORE its
                     * drop, so nothing is scheduled after shutdown. A backgrounded capture carries
                     * repeated `why=background` lines — that is the instrument, not a fault.
                     * Trigger A is unaffected. */
                    chatSpareFirstWarmScheduled = false;
                    Logging.info("[CDPERF] chat warm refused why=background");   // ★ Session P [CDPERF] — TEMPORARY (#802 r11: a warm that silently did not happen reads as "the trigger never fired")
                    return;
                }
                // The column a chat would take NOW — the spare is staged where it will present,
                // so a READY spare attaches without a WebView resize (re-homed only if the
                // window mode changes in between). The gate logs every other refusal itself.
                warmSpareChat(() => SingleChatPage.createSpare(), rightContent.IsVisible ? 1 : -1);
            }
            catch (Exception ex)
            {
                Logging.warn("chat spare warm failed: " + ex.GetType().Name);
            }
        }

        /* ★ #1132 lever 3 — DESKTOP RE-WARM (trigger C). A wide desktop window switches conversations by tag-replace and
         * never closes one, so trigger A (after a close, none remaining) never fires there and every open after the first
         * was cold (Windows 221 / 261 ms vs ~90 on a spare, #803 (7)). After a conversation PRESENTS on a wide desktop
         * window, warm the next spare BESIDE it. 600 ms: past the present's own 600 ms frame window, so the warm does not
         * land in (or skew) the open it follows. Same funnel (scheduleChatSpareWarm → warmChatSpareNow → warmSpareChat),
         * same dial (CHAT_SPARE_ENABLED); warmSpareChat keeps every refusal but `chat`, which it relaxes only through
         * spareMayWarmBesideOpenChat below — never beside a STAGING chat. Cost: ONE more resident chat WebView2 while a
         * conversation is open on desktop (the Android spare measured ~15 MB PSS, #802; WebView2 unmeasured). Phones and
         * narrow windows: unchanged. */
        private const int CHAT_SPARE_WARM_AFTER_PRESENT_MS = 600;

        private static bool isDesktopPlatform()
        {
            return DeviceInfo.Platform == DevicePlatform.WinUI || DeviceInfo.Platform == DevicePlatform.MacCatalyst;
        }

        protected override bool spareMayWarmBesideOpenChat(int column)
        {
            return OpenPerfRules.besideOpenChatPlacement(isDesktopPlatform(), rightContent.IsVisible, column);
        }

        /* ★ #1132 lever 5: a WARMING spare the tap took did not boot in time (or its attach threw) — SpixiContentPage
         * cancelled it. Re-run the tap: the slot is empty now, so onChat stamps `spare=0 why=none` and takes today's cold
         * path. `navKey` is the "chat:<address>" key onChat itself composed (never shell input). */
        protected override void onSpareClaimAbandoned(string navKey)
        {
            const string prefix = "chat:";
            if (!navKey.StartsWith(prefix, StringComparison.Ordinal))
            {
                return;
            }
            onChat(new Address(navKey.Substring(prefix.Length)), null);
        }

        public static IxiNumber calculateReceivedAmount(Transaction tx)
        {
            IxiNumber amount = 0;
            foreach (var entry in tx.toList)
            {
                if (IxianHandler.getWalletStorage().isMyAddress(entry.Key))
                {
                    amount += entry.Value.amount;
                }
            }
            return amount;
        }

        public void filterTransactions(string filter)
        {
            switch (filter)
            {

                case "sent":
                    {
                        transactionFilter = 1;
                        break;
                    }
                case "received":
                    {
                        transactionFilter = 2;
                        break;
                    }
                default:
                case "all":
                    {
                        transactionFilter = 0;
                        break;
                    }

            }
            loadTransactions(true);
        }
        public string filterToString(int filter)
        {
            switch (filter)
            {
                case 1:
                    return "sent";
                case 2:
                    return "received";
                case 0:
                default:
                    return "all";
            }
        }

        /* ★ #1132 lever 2 — the row inputs no dirty flag carries. Read in the tree (loadTransactions' addPaymentActivity):
         * a row renders the tx id, direction, the counterparty's NICKNAME (else its address), the raw epoch, the amount, the
         * amount × Node.fiatPrice, and the activity status. Status and new rows already raise shouldRefreshTransactions
         * (Node.addIncomingTransaction / addTransaction, SpixiTransactionInclusionCallbacks.refreshTransactionPages,
         * StreamProcessor transactionSend). The language re-bake and an OS theme flip reload the document (the latch
         * resets); an in-app theme pick is CSS only; the clock format is baked per document; hide-balance has its own push.
         * That leaves NAMES (a contact renamed, added, removed — Core's FriendList, many writers) and the FIAT PRICE
         * (Node.updateIxiPrice) — compared here against what the last push rendered. Cheap: one pass over the contacts. */
        private void raiseTxDirtyIfRowsStale()
        {
            try
            {
                IxiNumber? fiatAtPush = txPushedFiat;
                if (OpenPerfRules.walletRowsStale(txPushedToShell, walletNameSignatureNow(),
                    System.Threading.Interlocked.Read(ref txPushedNameSig), fiatAtPush != null && Node.fiatPrice != fiatAtPush))
                {
                    UIHelpers.shouldRefreshTransactions = true;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("wallet rows check failed: " + ex.GetType().Name);
            }
        }

        private static long walletNameSignatureNow()
        {
            List<KeyValuePair<byte[]?, string?>> names;
            lock (FriendList.friends)
            {
                names = FriendList.friends.Select(f => new KeyValuePair<byte[]?, string?>(f.walletAddress?.addressNoChecksum, f.nickname)).ToList();
            }
            return OpenPerfRules.walletNameSignature(names);
        }

        /* ★ S10 F6 (#1254): the FIRST Wallet tab visit painted an empty wallet, then the rows — the tab entry was the first
         * push this document ever got. Once the home shell is on screen (ixian:bootDropped) AND the document announced itself
         * (ixian:onload) — whichever comes SECOND (★ #46 r1 M4: with reduced motion bootDropped precedes the onload, whose
         * generation bump used to kill the pre-push; S10FixRules.PrePushGate) — ONCE per document and
         * S10FixRules.PrePushDelayMs later, the rows are pushed while the user is still on another tab: the same forced push
         * the tab entry makes (loadTransactions(true) — off the UI thread, under txPushLock), only when the document was never
         * fed and the wallet tab is not the current one (S10FixRules.walletPrePush). A document reloaded meanwhile → nothing
         * (its own events schedule again). UI thread only. */
        private readonly S10FixRules.PrePushGate prePushGate = new S10FixRules.PrePushGate();
        private int prePushDocGen = -1;
        private int prePushRanGen = -1;
        private int tab2ProbeDocGen = -1;
        private long bootDroppedT0 = 0;
        private int lastTxRows = 0;
        private int lastTxRowsGen = -1;

        private void scheduleWalletPrePush(bool fromOnLoad)
        {
            int gen = System.Threading.Volatile.Read(ref txDocGen);
            if (!fromOnLoad)
            {
                bootDroppedT0 = P1Perf.now();
            }
            if (!(fromOnLoad ? prePushGate.onLoaded(gen) : prePushGate.onDropped(gen)))
            {
                return;
            }
            prePushDocGen = gen;
            Task.Delay(S10FixRules.PrePushDelayMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    if (!running || gen != System.Threading.Volatile.Read(ref txDocGen) || !S10FixRules.walletPrePush(txPushedToShell, currentTab))
                    {
                        return;
                    }
                    prePushRanGen = gen;
                    long t0 = P1Perf.now();
                    Task.Run(() =>
                    {
                        try
                        {
                            loadTransactions(true);   // on the pool: the burst runs here, so its end is the probe's end
                            if (P1Perf.enabled)
                            {
                                P1Perf.line("wallet prepush rows=" + System.Threading.Volatile.Read(ref lastTxRows) + " ms=" + P1Perf.msSince(t0));   // TEMPORARY [P1]
                            }
                        }
                        catch (Exception e)
                        {
                            Logging.warn("wallet prepush skipped (" + e.GetType().Name + ")");
                        }
                    });
                }
                catch (Exception e)
                {
                    Logging.warn("wallet prepush skipped (" + e.GetType().Name + ")");
                }
            }));
        }

        /** ★ S10 F6 — TEMPORARY, retire with the [P1] set: the first Wallet tab visit of a document — was it pre-pushed, how
         *  many rows did this document get before it, how long after bootDropped (-1 = no bootDropped for this document). */
        private void probeFirstWalletVisit()
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            int gen = System.Threading.Volatile.Read(ref txDocGen);
            if (tab2ProbeDocGen == gen)
            {
                return;
            }
            tab2ProbeDocGen = gen;
            int rows = System.Threading.Volatile.Read(ref lastTxRowsGen) == gen ? System.Threading.Volatile.Read(ref lastTxRows) : 0;
            long ms = prePushDocGen == gen ? P1Perf.msSince(bootDroppedT0) : -1;
            P1Perf.line("wallet tab2 first prepushed=" + (prePushRanGen == gen ? "1" : "0") + " rows=" + rows + " ms=" + ms);
        }

        /* ★ S11 F (#1262, Damir: "I have a feeling it loads when I open mini apps"): the Apps twin of the F6 wallet
         * pre-push above. Nothing fed the installed list at boot (UIHelpers.shouldRefreshApps starts false), so the FIRST
         * tab3 entry of a document ran loadApps(true) on the UI thread — per app an icon file read + base64
         * (Utils.imageToDataUri) and one EvaluateJavaScript carrying that data URI, then reloadScreen() per chat page.
         * Same pattern, own state: a second S10FixRules.PrePushGate over the SAME document generation (txDocGen — bumped
         * exactly where appsPushedToShell resets), S11AppsRules.AppsPrePushDelayMs later (after the wallet burst), only a
         * never-fed document while Apps is not current (S11AppsRules.appsPrePush), the SAME forced push the tab entry makes
         * (loadApps(true) — on the pool, like the tick's loadApps(false) already runs; appsPushLock serializes it).
         * No new push, no network: the list and icons are local files. UI thread only. */
        private readonly S10FixRules.PrePushGate appsPrePushGate = new S10FixRules.PrePushGate();
        private int appsPrePushDocGen = -1;
        private int appsPrePushRanGen = -1;
        private int appsTab3ProbeDocGen = -1;
        private long appsBootDroppedT0 = 0;
        private bool appsPrePushing = false;   // written and read only under appsPushLock

        private void scheduleAppsPrePush(bool fromOnLoad)
        {
            int gen = System.Threading.Volatile.Read(ref txDocGen);
            if (!fromOnLoad)
            {
                appsBootDroppedT0 = P1Perf.now();
            }
            if (!(fromOnLoad ? appsPrePushGate.onLoaded(gen) : appsPrePushGate.onDropped(gen)))
            {
                return;
            }
            appsPrePushDocGen = gen;
            Task.Delay(S11AppsRules.AppsPrePushDelayMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    if (!running || gen != System.Threading.Volatile.Read(ref txDocGen) || !S11AppsRules.appsPrePush(appsPushedToShell, currentTab))
                    {
                        return;
                    }
                    appsPrePushRanGen = gen;
                    long t0 = P1Perf.now();
                    Task.Run(() =>
                    {
                        try
                        {
                            lock (appsPushLock)
                            {
                                /* re-checked under the lock: a tab3 entry (or the tick) that pushed while this waited → nothing */
                                if (gen != System.Threading.Volatile.Read(ref txDocGen) || appsPushedToShell)
                                {
                                    return;
                                }
                                appsPrePushing = true;   // read by loadApps under this same lock: no chat-page reload
                                try
                                {
                                    loadApps(true);   // on the pool: the burst runs here, so its end is the probe's end
                                }
                                finally
                                {
                                    appsPrePushing = false;
                                }
                            }
                            if (P1Perf.enabled)
                            {
                                P1Perf.line(S11AppsRules.prePushLine(installedAppCount(), P1Perf.msSince(t0)));   // TEMPORARY [P1]
                            }
                        }
                        catch (Exception e)
                        {
                            Logging.warn("apps prepush skipped (" + e.GetType().Name + ")");
                        }
                    });
                }
                catch (Exception e)
                {
                    Logging.warn("apps prepush skipped (" + e.GetType().Name + ")");
                }
            }));
        }

        /** ★ S11 F — the tab3 entry. The latch is read INSIDE appsPushLock (Monitor is re-entrant; loadApps takes it
         *  again): read outside, a tap during a running pre-push saw "not fed", waited for the lock and pushed the whole
         *  list a second time. Unchanged otherwise: the first entry of a never-fed document forces, then the gate decides. */
        private void enterAppsTab()
        {
            long t0 = P1Perf.now();
            lock (appsPushLock)
            {
                loadApps(!appsPushedToShell);
            }
            probeFirstAppsVisit(t0);   // ★ S11 F — TEMPORARY [P1]
        }

        /** ★ S11 F — TEMPORARY, retire with the [P1] set: the first Apps tab visit of a document — was it pre-pushed, how
         *  many apps, how long after bootDropped (-1 = no bootDropped for this document), what the entry cost. */
        private void probeFirstAppsVisit(long entryT0)
        {
            if (!P1Perf.enabled)
            {
                return;
            }
            int gen = System.Threading.Volatile.Read(ref txDocGen);
            if (appsTab3ProbeDocGen == gen)
            {
                return;
            }
            appsTab3ProbeDocGen = gen;
            long ms = appsPrePushDocGen == gen ? P1Perf.msSince(appsBootDroppedT0) : -1;
            P1Perf.line(S11AppsRules.firstVisitLine(appsPrePushRanGen == gen, installedAppCount(), ms, P1Perf.msSince(entryT0)));
        }

        private static int installedAppCount()
        {
            var apps = Node.MiniAppManager.getInstalledApps();
            lock (apps)
            {
                return apps.Count;
            }
        }

        public void loadTransactions(bool forceRefresh)
        {
            /* ★★ ROUND 2 — THIS FLUSH MUST NEVER RUN ON THE UI THREAD.
             * The body below reads the WHOLE activity history: count 0 means unlimited,
             * and every surviving row costs one getActivityById under Ixian-Core's storage
             * lock. Two callers reach it from the UI thread — the tab2 branch of the shell
             * URL handler (:847) and filterTransactions (:2367) — and a third runs it on
             * Node.updateUILoop's pool thread every 2 s (:2763).
             * Before txPushLock a tap paid for its own scan. With txPushLock a tap ALSO
             * waited for the tick's scan. Either way the Wallet tab freezes under the
             * finger, and the second one is a freeze this batch would have added.
             * One guard removes both, and it removes the older half as well: hand the work
             * to the pool and return at once. Nothing is lost — every row leaves through
             * Utils.sendUiCommand, which marshals to the main thread itself
             * (SpixiContentPage.evaluateJavascript), so this method never needed the UI
             * thread. Neither UI caller reads state after the call.
             * ⚠ The recursion terminates. Task.Run always runs on a thread-pool thread,
             * where MainThread.IsMainThread is false, so the second entry falls through to
             * the lock.
             * ⚠ The catch is not decoration. On the UI thread a throw used to reach the
             * caller's handler. On the pool it would be an unobserved task exception.
             * ⚠ WHAT THIS TRADES. Two queued flushes may run in either order. That is
             * harmless here and only here: addPaymentActivity reads transactionFilter LIVE,
             * per row, so both runs paint the same list from the same field. Capture that
             * field into a local and the order stops being harmless. */
            if (MainThread.IsMainThread)
            {
                Task.Run(() =>
                {
                    try
                    {
                        loadTransactions(forceRefresh);
                    }
                    catch (Exception e)
                    {
                        Logging.error("Exception occurred in loadTransactions: " + e.GetType().Name);
                    }
                });
                return;
            }
            lock (txPushLock)
            {
                if (!forceRefresh && !UIHelpers.shouldRefreshTransactions)
                {
                    return;
                }
                if (detailContent != null)
                {
                    detailContent.updateScreen();
                }
                UIHelpers.shouldRefreshTransactions = false;
                // ★ #1132 lever 2: what these rows will render of the names and the price, read BEFORE the rows are built —
                // a rename or a price tick DURING the burst then differs from it and re-raises the gate (raiseTxDirtyIfRowsStale)
                long nameSigAtPush = walletNameSignatureNow();
                IxiNumber fiatAtPush = Node.fiatPrice;
                int txGenAtPush = System.Threading.Volatile.Read(ref txDocGen);   // ★ #46 r1 A-N5: the document these rows are for
                long p1T0 = P1Perf.now();   // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: the push burst
                int p1Rows = 0;
                Utils.sendUiCommand(this, "clearPaymentActivity", filterToString(transactionFilter));

                void addPaymentActivity(ActivityObject activity)
                {
                    Transaction tx = activity.transaction;
                    string received = "1";
                    string tx_text = tx.pubKey.ToString();
                    IxiNumber amount = tx.amount;
                    if (IxianHandler.getWalletStorage().isMyAddress(tx.pubKey))
                    {
                        tx_text = tx.toList.First().Key.ToString();
                        Friend? friend = FriendList.getFriend(tx.toList.First().Key);
                        if (friend != null)
                        {
                            tx_text = friend.nickname;
                        }

                        received = "0";
                        if (transactionFilter == 2)
                            return;
                    }
                    else
                    {
                        Friend? friend = FriendList.getFriend(tx.pubKey);
                        if (friend != null)
                        {
                            tx_text = friend.nickname;
                        }
                        amount = calculateReceivedAmount(tx);
                        if (transactionFilter == 1)
                            return;
                    }
                    string amount_string = Utils.amountToHumanFormatString(amount);
                    string fiat_amount_string = Utils.amountToHumanFormatString(amount * Node.fiatPrice);

                    string confirmed = "error";
                    if (activity.status == IXICore.Activity.ActivityStatus.Final)
                    {
                        confirmed = "true";
                    }
                    else if (activity.status == IXICore.Activity.ActivityStatus.Pending)
                    {
                        confirmed = "false";
                    }
                    else if (activity.status == IXICore.Activity.ActivityStatus.Unknown)
                    {
                        confirmed = "unknown";
                    }
                    else
                    {
                        confirmed = "error";
                    }

                    // iOS-55 (#325, W1 LANDED): push the RAW EPOCH (seconds) — the shell
                    // formats it via formatTxTimestamp/docLocale, the same translation
                    // machinery as chat rows. The old pre-formatted string came out of
                    // DateTime.ToString under the .NET culture, which never follows the
                    // APP language (wallet rows stayed English under sl-si). The shell
                    // numeric-detects, so an OLD shell build shows raw digits only in a
                    // mismatched-build scenario (bundle always ships both together).
                    string time = activity.timestamp.ToString();
                    Utils.sendUiCommand(this, "addPaymentActivity", tx.getTxIdString(), received, tx_text, time, amount_string, fiat_amount_string, confirmed);
                    p1Rows++;   // ★ P-1 (#1127) — TEMPORARY
                }

                foreach (var activity in Node.activityStorage.getActivitiesByStatus(IXICore.Activity.ActivityStatus.Rejected, true))
                {
                    addPaymentActivity(activity);
                }

                foreach (var activity in Node.activityStorage.getActivitiesByStatus(IXICore.Activity.ActivityStatus.Reverted, true))
                {
                    addPaymentActivity(activity);
                }

                foreach (var activity in Node.activityStorage.getActivitiesByStatus(IXICore.Activity.ActivityStatus.Pending, true))
                {
                    addPaymentActivity(activity);
                }

                foreach (var activity in Node.activityStorage.getActivitiesBySeedHashAndType(IxianHandler.getWalletStorage().getSeedHash(), null, null, 0, true))
                {
                    if (activity.status == IXICore.Activity.ActivityStatus.Rejected
                        || activity.status == IXICore.Activity.ActivityStatus.Reverted
                        || activity.status == IXICore.Activity.ActivityStatus.Pending)
                    {
                        continue;
                    }
                    var activityWithTx = Node.activityStorage.getActivityById(activity.id, null, true);
                    addPaymentActivity(activityWithTx);
                }

                // ★ #1132 lever 2: AFTER the loop and only if this document could receive it — the #340 rule appsPushedToShell
                // follows (a burst queued into an unloaded page is dropped by Dispose; latching on it would strand the wallet empty)
                System.Threading.Interlocked.Exchange(ref txPushedNameSig, nameSigAtPush);
                txPushedFiat = fiatAtPush;
                System.Threading.Interlocked.Exchange(ref txPushedGen, OpenPerfRules.walletLatchAfterBurst(pageLoaded, txGenAtPush));
                System.Threading.Volatile.Write(ref lastTxRows, p1Rows);   // ★ S10 F6 — TEMPORARY [P1]: the probes' row count
                System.Threading.Volatile.Write(ref lastTxRowsGen, txGenAtPush);

                /* ★ #506③ — the END of the burst, which this flush never announced.
                 *
                 * Damir on device: the empty state arrives about a second late on wallet and
                 * mini-apps but not on chats. The row read that as "the other two lack the
                 * zeroReady gate chats has"; they do NOT — all three are gated. The gate IS
                 * the delay: chats opens it on the real clearChatsDone verb, while wallet and
                 * apps had none and could only guess with a 400 ms quiet window after the last
                 * push.
                 *
                 * This method is synchronous and every push is already out, so the end of the
                 * burst is exactly here — no guessing left. Mirrors clearChatsDone (:2299),
                 * which has carried the same job for the chats flush since #189.
                 * ⚠ The shell keeps its quiet-window timer as a BELT, so an older exe that
                 * never sends this still opens the gate on the old schedule. */
                Utils.sendUiCommand(this, "clearPaymentActivityDone");
                if (P1Perf.enabled)
                {
                    // ★ P-1 (#1127) — TEMPORARY: the burst is queued here (sendUiCommand marshals; the WebView runs it after).
                    P1Perf.line("wallet txpush rows=" + p1Rows + " force=" + (forceRefresh ? "1" : "0") + " ms=" + P1Perf.msSince(p1T0));
                }
            }
        }

        /* ★ N76 (#391, Damir's dial): does this account hold anything worth losing yet?
         *
         * The onboarding tail asked every new user to make a backup on the screen right
         * after account creation — the one moment they have NOTHING to protect and have
         * not seen the app. The tail is gone; the nudge now waits for the FIRST REAL
         * ASSET and fires once, and the 30-day period starts from there.
         *
         * A contact covers "a message was sent" on its own: there is no way to send one
         * without adding a contact first, and the contact is itself the thing a lost
         * account cannot rebuild. The BALANCE leg is not optional — funds can arrive
         * before any messaging happens at all.
         *
         * Cheap enough for the 1 Hz tick: a count and a cached balance, both already
         * read elsewhere in this file. Never throws the tick (the whole updateScreen
         * body is fenced, but a nudge must not be the thing that stops it). */
        private bool hasBackupWorthyAsset()
        {
            try
            {
                lock (FriendList.friends)
                {
                    /* ★ review MAJOR-3: a bare Count > 0 is not "an asset". It counts
                     * (a) the Spixi Group Chat bot, which the chat-list empty-state CTA this
                     * same batch added puts there on ONE tap — so the nudge fired a second
                     * after the user tapped Join, on an account with nothing to protect, and
                     * burned the 30-day slot; and (b) UNAPPROVED incoming contact requests,
                     * which live in this list too (loadChats reads them from here and routes
                     * them to the requests feed) — one unsolicited request on a fresh account
                     * did the same. An asset is a contact the user actually has: approved,
                     * not queued for deletion, not the bot.
                     *
                     * ★ F-1 (#395, #399): the guard above read `friend.approved`, and that flag
                     * is DEAD for this purpose. `Friend.approved` DEFAULTS TO TRUE
                     * (Ixian-Core Friend.cs:196; ctor :233 `bool approve = true`) and every
                     * OUTGOING request in this app adds the friend without passing it
                     * (joinBot · ContactNewPage :195 · SingleChatPage :1426 ·
                     * SpixiContentPage.addContactByAddress) — line numbers deliberately omitted where
                     * this batch moved the code — so it is true from the moment you SEND a
                     * request, and the nudge fired on the community bot one second after the
                     * Join tap and on a scanned QR before the other side accepted. Only an
                     * INCOMING request clears it (CoreStreamProcessor :1763/:1837 pass false).
                     *
                     * The live signal is the STATE. All four outgoing sites pass
                     * FriendState.RequestSent; the handshake sets Approved
                     * (CoreStreamProcessor :1908/:1991/:2181/:2236); a pre-v6 stored friend is
                     * upgraded to Approved on load when an aes key is present (Friend.cs:341),
                     * so legacy accounts still count. Two useful consequences: a GROUP is
                     * created Approved (GroupChat.cs:34/:70) and counts, which is right — a
                     * group is not rebuildable either; and the community BOT never reaches
                     * Approved at all (handleAcceptAddBot :2072-2097 sets bot mode and the
                     * handshake status, never the state), so it is excluded even in the window
                     * before `bot` flips true. Keep `!friend.bot` as the belt. */
                    foreach (Friend friend in FriendList.friends)
                    {
                        if (friend != null && friend.state == FriendState.Approved && !friend.pendingDeletion && !friend.bot)
                        {
                            return true;
                        }
                    }
                }

                if (Node.getAvailableBalance() > 0)
                {
                    return true;
                }
            }
            catch (Exception e)
            {
                Logging.warn("Exception while testing for a backup-worthy asset: " + e.GetType().Name);
            }

            return false;
        }

        private void displayBackupReminder()
        {
            if (!Preferences.Default.ContainsKey("backupReminderTimestamp"))
            {
                // ★ N76: no stamp = this account has never been nudged. Wait for the
                // first asset instead of firing on the first tick after creation.
                // A RESTORE seeds the stamp at the restore itself (LaunchPage.onRestore),
                // so a restored account skips this branch entirely and only ever sees the
                // 30-day reminder — "don't ask someone who just restored from a backup".
                if (!hasBackupWorthyAsset())
                {
                    return;
                }
            }
            else if (Clock.getTimestamp() - long.Parse(Preferences.Default.Get("backupReminderTimestamp", "").ToString()) <= Config.backupReminder)
            {
                return;
            }
            // ★ S2 (Session AD): a backup made within the reminder period suppresses the
            // nudge HERE (the home shell used to gate this on its localStorage stamp).
            long lastBackup = BackupPage.lastBackupTimestamp();
            if (lastBackup > 0 && Clock.getTimestamp() - lastBackup <= Config.backupReminder)
            {
                return;
            }

            Utils.sendUiCommand(this, "toggleAnimatedSlider", "backup-prompt");
            /* ★ H-3 (#1245, Damir): "Not now" sends nothing, so the push-time stamp stays — it is what holds the
             * nudge back for 30 days after a dismiss. "Back up now" (ixian:backup) stamps again at the click. */
            Preferences.Default.Set("backupReminderTimestamp", Clock.getTimestamp().ToString());
            System.Threading.Interlocked.Exchange(ref backupNudgeOpen, 1);
        }

        /// <summary>★ H-3 (#1245): 1 = the backup nudge was pushed and its "Back up now" has not fired yet.</summary>
        private static int backupNudgeOpen;

        private void updateDebugOverlay()
        {
            if (!devMode)
            {
                return;
            }

            string info = "";
            info += "<a title='Network Messages (Received/Sent/Error Sending)'><span>NETM:</span>" + RemoteEndpoint.receivedNetworkMessages + "/" + RemoteEndpoint.sentNetworkMessages + "/" + (RemoteEndpoint.toSendNetworkMessages - RemoteEndpoint.sentNetworkMessages) + "</a>";
            info += "<a title='Stream Messages (Received/To Send/Sent)'><span>STRM:</span>" + CoreStreamProcessor.receivedStreamMessages + "/" + PendingMessageProcessor.toSendStreamMessages + "/" + PendingMessageProcessor.sentStreamMessages + "</a>";
            info += "<a title='Offline Messages (Received/Sent)'><span>OFFM:</span>" + OfflinePushMessages.receivedOfflineMessages + "/" + OfflinePushMessages.sentOfflineMessages + "</a>";
            info += "<a title='Pending Stream Messages'><span>PSTRM:</span>" + CoreStreamProcessor.pendingMessageProcessor.countPendingMessages() + "</a>";
#if ANDROID
            /* ★ AND-7b (#407): show what the app actually asked the system bars for, live
             * and per tab. Damir reported the glyphs inverting against the app theme; the
             * rule here is instrument, do not guess (#215), and the on-screen probe is
             * faster for him than sharing a log. "glyphs=dark" = we asked for dark icons,
             * i.e. we believe the surface under them is light. */
            info += "<a title='System bars: colour asked for, its luminance, and the glyph colour requested'><span>BAR:</span>" + Spixi.SPlatformUtils.lastBarState + "</a>";
#endif
            Utils.sendUiCommand(this, "updateDebugInfo", info);
        }

        /* ★ #612: how many UNBLOCKED ticks a pending notification deep link may wait for
         * the friend to load. `updateUILoop` ticks every two seconds (Node.cs), so ten is
         * ~20 s of real waiting — a CEILING, not a target; the common case resolves on the
         * first tick. ⚠ Ticks spent BLOCKED (a lock up, a page staging) are not counted at
         * all: waiting is correct there and has no bound worth imposing, which is what
         * Android's equivalent does. The budget is keyed to the address it is counting for,
         * so a second tap does not inherit the first tap's spent ticks. */
        private const int STARTING_SCREEN_MAX_WAITS = 10;
        private int startingScreenWaits = 0;
        private string startingScreenPending = "";

        // Executed every second
        public override void updateScreen()
        {
            try
            {
                base.updateScreen();

                if (App.startingScreen != "")
                {
                    /* ★★ #612 (device row C8): A NOTIFICATION TAP LANDED ON THE CHATS LIST
                     * INSTEAD OF THE CHAT IT CAME FROM.
                     *
                     * The push carries `fa`, the sender's address, and the tap handler does
                     * read it — it writes it here. The defect is what happened next: the
                     * global was CLEARED first and the navigation attempted second, so every
                     * way the attempt could fail silently consumed the deep link.
                     *   · `onChat` returns without doing anything when the friend is not yet
                     *     in FriendList — a race a cold start is guaranteed to run;
                     *   · `pushPageLoaded` deliberately DROPS the target while a modal
                     *     overlay (the resume lock) is up, or while another page is staging.
                     *     Its own comment names this vector and says the link is lost.
                     * Android has never had the bug: `MainActivity.tryNavigateToChat` refuses
                     * to drive the navigation while those two predicates hold, and retries.
                     * The rule moves here, where both platforms pass: DO NOT CONSUME WHAT
                     * YOU HAVE NOT DELIVERED.
                     *
                     * ⚠ ROUND 2 (adversarial review). Three corrections, all of them the
                     * difference between a fix and a new defect:
                     *   1. THE COUNTER DOES NOT RUN WHILE BLOCKED. `updateUILoop` ticks every
                     *      TWO seconds (Node.cs), not one, so the first cut's ceiling was ~20s
                     *      — and it burned that budget during the LOCK, which is the one state
                     *      where waiting is unambiguously right. Enter a password slowly and
                     *      the link was dropped before the lock closed: the very symptom this
                     *      is fixing. Android counts only unblocked attempts; so does this.
                     *   2. IT NO LONGER SWALLOWS THE TICK. `return`ing on every unresolved
                     *      tick skipped connectivity, the update banner, the backup reminder
                     *      and the periodic loaders for the whole wait — during a cold start,
                     *      which is exactly when the user is watching.
                     *   3. THE BUDGET IS KEYED TO THE ADDRESS. A second tap overwrites
                     *      `App.startingScreen`, and an un-keyed counter handed the new link
                     *      the old link's spent budget. */
                    string startingScreen = App.startingScreen;
                    if (startingScreenPending != startingScreen)
                    {
                        startingScreenPending = startingScreen;
                        startingScreenWaits = 0;
                    }
                    bool blocked = SpixiContentPage.hasModalOverlay() || SpixiContentPage.isLockStaging() || appLockUp();   // the lock of a pause is a modal page of its own
                    bool known = false;
                    bool usable = true;
                    try
                    {
                        known = !blocked && FriendList.getFriend(new Address(startingScreen)) != null;
                    }
                    catch (Exception e)
                    {
                        // an unparseable address can never resolve — drop it rather than retry
                        // sweep G-3: no `e` — the address comes off a push intent extra and
                        // Ixian-Core's Address ctor formats it into the exception text
                        Logging.error("Start screen address is not usable, dropping the deep link: " + e.GetType().Name);
                        usable = false;
                    }
                    if (!usable)
                    {
                        App.startingScreen = "";
                        startingScreenPending = "";
                        startingScreenWaits = 0;
                    }
                    else if (known)
                    {
                        App.startingScreen = "";
                        startingScreenPending = "";
                        startingScreenWaits = 0;
                        try
                        {
                            onNoticeTap(new Address(startingScreen));
                        }
                        catch (Exception e)
                        {
                            Logging.error("Error in selecting start screen: " + e.GetType().Name);   // sweep G-3: no `e` — carries the address
                        }
                        return;
                    }
                    else if (!blocked && ++startingScreenWaits >= STARTING_SCREEN_MAX_WAITS)
                    {
                        Logging.warn("Start screen gave up after " + startingScreenWaits
                            + " unblocked ticks — the deep link is dropped");
                        App.startingScreen = "";
                        startingScreenPending = "";
                        startingScreenWaits = 0;
                    }
                    // and fall through: the rest of this tick still runs while we wait
                }

                /* ★ N40 (#383, Damir 2026-08-18): connectivity and "update available" were the
                 * two arms of ONE if/else. Three defects came out of that:
                 *   1. An advertised update hid the offline state FOREVER — the connectivity
                 *      arm was simply unreachable. The version check runs on a 1-hour period
                 *      (Config.cs:47), which is why the state was honest at boot and gone
                 *      "after long use" (the whole D-21/N40 symptom).
                 *   2. The update arm never owned `warningDisplayed`, so the latch it competed
                 *      for was left true and the `if (!warningDisplayed)` guard blocked the
                 *      offline push even if the arm had been reachable.
                 *   3. A throw anywhere in the version computation took the connectivity state
                 *      with it, on every tick, silently.
                 * Fix: connectivity FIRST and UNCONDITIONALLY, in its own try, and BEFORE every
                 * other worker in this method (review MINOR-5: a recurring throw in
                 * displayBackupReminder/loadApps/loadChats/loadTransactions aborts the tick
                 * and would starve connectivity through a different door); the version
                 * check runs last, in its own try. Damir's dial: BOTH may show — the shell
                 * routes them to different regions (title-state vs banner, home.html) and no
                 * longer clears one when the other lands. */
                try
                {
                    // Check the ixian dlt
                    if (NetworkClientManager.getConnectedClients(true).Count() > 0)
                    {
                        if (warningDisplayed)
                        {
                            Utils.sendUiCommand(this, "showWarning", "");
                            warningDisplayed = false;
                        }
                        connectivityWarningDelayCounter = 0;
                        // ★ N70: the offline→online EDGE. Nothing else in the app sees it.
                        // ★ #443: the edge is consumed only when the re-arm could actually
                        // ANSWER. If the very first check is still in flight when the network
                        // returns (!ready && !error), clearing the flag here threw the edge
                        // away and the next answer waited a full checkVersionSeconds — one
                        // hour — which is the same "never appears" the row was opened for,
                        // just slower. Holding the flag costs one early-returning call per
                        // tick and re-tries on the next tick instead.
                        if (sawOffline && rearmUpdateCheck())
                        {
                            sawOffline = false;
                        }
                    }
                    else
                    {
                        sawOffline = true;
                        // delay warning for one refresh cycle
                        if (connectivityWarningDelayCounter > 0)
                        {
                            if (!warningDisplayed)
                            {
                                Utils.sendUiCommand(this, "showWarning", SpixiLocalization._SL("global-connecting-dlt"));
                                warningDisplayed = true;
                            }
                            connectivityWarningDelayCounter = 0;
                        }
                        else
                        {
                            connectivityWarningDelayCounter++;
                        }
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occurred in HomePage.UpdateScreen: " + e);
                }

                displayBackupReminder();

                loadApps(false);

                /* ★ perfb1 P-11 (SpareRearm): a resume (or an unlock) has no chats flush of its own — a pending re-arm asks
                 * for ONE here, on the existing flag (no new push); never while a lock is up or staging, never in the
                 * background (#46 r1 A-3 / S-6). */
                if (SpixiContentPage.askSpareRearmFlush(appLockUp()))
                {
                    UIHelpers.shouldRefreshContacts = true;
                }

                if (UIHelpers.shouldRefreshContacts)
                {
                    loadChats();
                    loadContacts();
                    UIHelpers.shouldRefreshContacts = false;
                }

                SAgentChat.tickRows(); SAgentWork.tickRows(); updateContactStatus();
                raiseTxDirtyIfRowsStale();   // ★ #1132 lever 2: a rename / price tick reaches rows the tab entry no longer re-pushes
                loadTransactions(false);

                try
                {
                    string cur_version = Config.version.Substring(Config.version.IndexOf('-') + 1);

                    string new_version = checkForUpdate();
                    new_version = !new_version.StartsWith("(") ? new_version.Substring(new_version.IndexOf('-') + 1) : cur_version;

                    if (UpdateVerify.compareVersionsWithSuffix(new_version, cur_version) > 0)
                    {
                        /* Pushed EVERY tick, as it always was. Review MINOR-3: a C#-side
                          * "pushed already" latch is the D-20/#357 strand class all over again
                          * — a tick that lands in a reload window latches a DYING document and
                          * the notice is gone for the session. It is also redundant: the shell
                          * refuses a re-push of a notice the user dismissed (home.html
                          * dismissedNotice), so the dismissal survives without C# state. */
                        Utils.sendUiCommand(this, "showWarning", String.Format(SpixiLocalization._SL("global-update-available"), new_version));
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occurred in HomePage.UpdateScreen: " + e);
                }
                /* ★ #440/#443 — BLOCKCHAIN-SCAN PROGRESS. Every number already exists in
                 * the build; nothing in Spixi/Pages read block height before this.
                 *   current = IxianHandler.getLastBlockHeight() → Node.cs:599, the
                 *             TIV header scan's own position.
                 *   target  = IxianHandler.getHighestKnownNetworkBlockHeight() → Core's
                 *             default (IxianNode.cs:101) → a middle-third majority over
                 *             connected peers, clamped by a time estimate.
                 *   origin  = the FIRST non-zero height this session saw. ⚠ NOT
                 *             CoreConfig.bakedBlockHeight: a resumed run continues from
                 *             stored headers nowhere near it, so anchoring there makes
                 *             every launch read a few percent while the client is current.
                 * ★ ZERO IS UNKNOWN. getLastBlockHeight() is 0 before the first header
                 * lands and determineHighestNetworkBlockNum() is 0 with no peers —
                 * dividing them gives a confident 0%. Both are passed through verbatim
                 * and the shell owns the indeterminate state.
                 * Pushed only on CHANGE: this runs every second and the scan steps 250
                 * headers at a time, so an unconditional push would be mostly noise. */
                try
                {
                    ulong scanCurrent = IxianHandler.getLastBlockHeight();
                    /* ★ #453, Damir on device: the bar restarted at 0% on EVERY launch even
                     * after #451 persisted the anchor — because of WHICH height we asked for.
                     * `getHighestKnownNetworkBlockHeight()` is max(OUR height, the peer
                     * majority), and the majority is 0 until peers connect. So for the first
                     * seconds of every launch it returned our OWN height, target == current,
                     * the caught-up test below read that as "current" and WIPED the anchor.
                     * Peers then arrived, target jumped, and the anchor re-set to wherever
                     * the scan was: 0%. It also made the row vanish in that same window.
                     * `determineHighestNetworkBlockNum()` returns 0 with no peers, which is
                     * the "we do not know yet" signal — and the shell already owns that
                     * state as INDETERMINATE. So ask for the raw answer and pass the zero
                     * through instead of hiding it behind a max(). */
                    ulong scanTarget = CoreProtocolMessage.determineHighestNetworkBlockNum();

                    /* ★ F6 — THE FIX, and the device log is what found it. #453 already
                     * handled "no peers yet" (target 0) and "target == current at boot". It
                     * did NOT handle a target that is a real, non-zero, WILDLY STALE number:
                     *     [SCANDIAG] current=6028792 target=5333999 origin=0 lag=-694793
                     * — the peer majority reporting a height ~700 000 blocks behind us, for
                     * roughly the first 40 seconds of a run.
                     *
                     * That single bad reading caused BOTH halves of what Damir saw:
                     *   · the shell's caught-up test is `lag <= 2`, and a NEGATIVE lag
                     *     satisfies it, so the row vanished while the phone was 150 000
                     *     blocks behind — "appears and disappears at random";
                     *   · worse, the anchor logic below read it as caught up and RETIRED the
                     *     origin, so when the target corrected the bar re-anchored to the
                     *     current height and restarted from 0 % — exactly his note, "the scan
                     *     was at 19 %, I restarted, and now there's no scan".
                     *
                     * A target we cannot believe is not "caught up", it is NOT KNOWN — and
                     * this codebase already has a channel for that, the zero the shell renders
                     * as indeterminate. So an implausible target is converted into it rather
                     * than given a new state of its own.
                     *
                     * ⚠ ADDITIVE comparison, never a ulong subtraction (#453, and the pin
                     * that caught the same class in this batch's own probe). */
                    if (scanTarget > 0 && scanCurrent > scanTarget + SCAN_TARGET_STALE_MARGIN)
                    {
                        Logging.info("[SCANDIAG] target " + scanTarget + " is below current "
                            + scanCurrent + " by more than " + SCAN_TARGET_STALE_MARGIN
                            + " — not credible, treating as UNKNOWN");
                        scanTarget = 0;
                    }

                    if (scanCurrent > 0)
                    {
                        if (!scanOriginLoaded)
                        {
                            scanOriginLoaded = true;
                            try
                            {
                                string stored = Preferences.Default.Get(SCAN_ORIGIN_PREF, "");
                                if (!string.IsNullOrEmpty(stored))
                                {
                                    ulong.TryParse(stored, out scanOriginBlock);
                                }
                            }
                            catch (Exception) { scanOriginBlock = 0; }
                        }

                        ulong newOrigin = scanOriginBlock;
                        /* ⚠ `scanTarget > 0` is the whole guard: a zero target means NO PEERS,
                         * not "caught up", and clearing on it is exactly the #453 bug.
                         * ⚠ And the comparison is ADDITIVE, never `scanTarget - scanCurrent`:
                         * these are ulongs, so a target BELOW the current height — normal
                         * when we are momentarily ahead of what peers report — underflows to
                         * an enormous number and the test silently never fires. */
                        if (scanTarget > 0 && scanTarget <= scanCurrent + SCAN_CURRENT_LAG)
                        {
                            // Caught up — retire the anchor so the NEXT gap starts at 0%.
                            newOrigin = 0;
                        }
                        else if (scanOriginBlock == 0 || scanCurrent < scanOriginBlock)
                        {
                            /* We just fell behind, OR the current height dropped below the
                             * anchor — a re-org, a restore or a storage reset. Without the
                             * second case the bar sits frozen at 0% for the whole catch-up
                             * and then jumps (audit MINOR-4). */
                            newOrigin = scanCurrent;
                        }
                        if (newOrigin != scanOriginBlock)
                        {
                            scanOriginBlock = newOrigin;
                            try { Preferences.Default.Set(SCAN_ORIGIN_PREF, scanOriginBlock.ToString()); }
                            catch (Exception) { }
                        }
                    }
                    if (scanCurrent != lastScanCurrent || scanTarget != lastScanTarget)
                    {
                        lastScanCurrent = scanCurrent;
                        lastScanTarget = scanTarget;
                        /* #456: FOURTH ARGUMENT, additive. The shell decides visibility —
                         * it is the side that knows the balance and the row count — so
                         * this only reports whether the wallet was generated here. An
                         * older shell ignores the extra argument. */
                        /* ★ F6 INSTRUMENTATION (log only — Damir: "the scan row appears and
                         * disappears at random"). #294 forbids building past a missing repro,
                         * and this one cannot be decided from source: BOTH suspects in
                         * scan-progress.js:164-224 are consistent with what he saw — the
                         * SHOW_LAG 20 / HIDE_LAG 2 hysteresis oscillating around the band,
                         * and the indeterminate (target == 0) frame un-hiding a row the lag
                         * test had just hidden, which is the #446 MAJOR shape turned on
                         * itself.
                         *
                         * The triple is logged at the PUSH, so the log shows exactly what the
                         * shell was told and in what order. `lag` is printed because it is
                         * the number the shell actually branches on: a log that alternates
                         * lag=3, lag=1, lag=25 is the hysteresis, while one that stays stable
                         * but is punctuated by target=0 frames is the indeterminate re-show.
                         * Two different fixes; one 60-second log tells them apart.
                         *
                         * Only fires when a value CHANGED (the enclosing guard), so a quiet
                         * chain writes nothing. */
                        Logging.info("[SCANDIAG] current=" + scanCurrent
                            + " target=" + scanTarget
                            + " origin=" + scanOriginBlock
                            + " lag=" + blockGap(scanTarget, scanCurrent)
                            + " createdHere=" + (walletCreatedHere ? "1" : "0"));
                        Utils.sendUiCommand(this, "setScanProgress",
                            scanCurrent.ToString(), scanTarget.ToString(), scanOriginBlock.ToString(),
                            walletCreatedHere ? "1" : "0");
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occurred while reporting scan progress: " + e);
                }

                IxiNumber availableBalance = Node.getAvailableBalance();
                string balance = Utils.amountToHumanFormatString(availableBalance);
                string fiatBalance = Utils.amountToHumanFormatString(Node.fiatPrice * availableBalance);
                Utils.sendUiCommand(this, "setBalance", balance, fiatBalance, IxianHandler.localStorage.nickname);

                // Check if we should reload certain elements
                if (Node.changedSettings == true)
                {
                    Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(IxianHandler.localStorage.getOwnAvatarPath()));   // X1
                    Node.changedSettings = false;
                }

                SPushService.clearNotifications(FriendList.getUnreadMessageCount());

                updateDebugOverlay();
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred in HomePage.UpdateScreen: " + e);
            }
        }

        public void OnUpdateUI()
        {
            try
            {
                if (!App.isInForeground)
                {
                    return;
                }

                // C18 (#265, Opus review MINOR-5): consume the global refresh flag HERE.
                // Nine pages override updateScreen() WITHOUT calling base (MiniApp,
                // ContactDetails, WalletSent, Downloads, Dev, Contributors, Apps,
                // AppNew, AppDetails) — with one of those stack-last AND another as the
                // top overlay, nothing consumed the flag and the ring never rendered
                // anywhere. HomePage always ticks, so this is the reliable consumer;
                // flag cleared FIRST, then a single broadcast to every call-capable
                // WebView (base.updateScreen keeps working for the present-time path).
                if (UIHelpers.refreshAppRequests)
                {
                    UIHelpers.refreshAppRequests = false;
                    SpixiContentPage.broadcastCallState();
                }
                /* ★★ #46 loop O (L11 F2): `Last()` threw "Sequence contains no elements"
                 * when the 2 s tick landed inside the teardown window, where the
                 * NavigationStack is empty. The throw is caught below, so it was noise —
                 * but it is noise that hides a REAL error in exactly the window where an
                 * error matters. `LastOrDefault()` returns null there, and every use of
                 * `page` below already tolerates null. */
                /* ★ C-01 (#1245): this tick runs on Node.updateUILoop's POOL thread — the NavigationStack is read on
                 * the MAIN thread (a copy, Utils.navigationStackSnapshot), bounded at 500 ms; a busy main thread falls
                 * back to the last main-thread copy instead of enumerating the live list off-thread. */
                Page[] navCopy;
                if (MainThread.IsMainThread)
                {
                    navCopy = Utils.navigationStackSnapshot();
                }
                else
                {
                    Task<Page[]> navRead = MainThread.InvokeOnMainThreadAsync(() => Utils.navigationStackSnapshot());
                    navCopy = navRead.Wait(500) ? navRead.Result : Utils.navigationStackSnapshot();
                }
                Page? page = navCopy.LastOrDefault();
                if (page is not null and SpixiContentPage)
                {
                    var scPage = (SpixiContentPage)page;
                    if (scPage.pageLoaded
                        && scPage.WebView != null
                        && scPage.WebView.IsEnabled)
                    {
                        scPage.updateScreen();
                    }
                }

                if (page == this
                    && detailContent is not null)
                {
                    ((SpixiContentPage)detailContent).updateScreen();
                }

                // #225: overlays are live surfaces outside the NavigationStack — tick
                // the TOP one (parity with the old top-of-stack behaviour: the chat
                // overlay gets its online-status/nick updates every second).
                var topOverlay = SpixiContentPage.getTopOverlay();
                if (topOverlay != null && topOverlay.pageLoaded)
                {
                    topOverlay.updateScreen();
                }
                // #247: with a chat-info PANE open, the conversation sits BELOW it in
                // the overlay stack but stays VISIBLE beside it — keep it ticking too
                // (it was the top overlay whenever visible before the pane existed).
                if (topOverlay is ContactDetails)
                {
                    foreach (SpixiContentPage op in SpixiContentPage.getOverlayPages())
                    {
                        if (op is SingleChatPage && op.pageLoaded)
                        {
                            op.updateScreen();
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.error("Exception occured in onUpdateUI: {0}", ex);
            }
        }

        // #225: overlays never fire OnAppearing on this host (it is never detached) —
        // per-close refreshes live here instead.
        /* ★ Session I — L14 cover handshake: SettingsPage received `ixian:handoff` and is
         * holding its pop. Tell the home shell to consume the hand-off NOW (it mounts the
         * directory cover and answers `ixian:coverpainted`), instead of leaving the
         * consumer to a storage event that WKWebView may never fire. */
        protected internal override void onCoverHandoff()
        {
            Utils.sendUiCommand(this, "onHandoff");
        }

        /* ★ S11's store retired (Session AD). The Account page used to hand "land on the
         * tab I tapped" to this shell through a localStorage key (`spixi.landtab`, #238:
         * a storage event + focus/visibility fallbacks + a 15 s staleness guard + the
         * [LANDTAB] probe that measured which consumer won). It is ONE PUSH now:
         * SettingsPage receives `ixian:landtab:<id>` from its shell and forwards it here
         * BEFORE it sends its own exit verb, so the home document switches its tab while
         * it is still covered — the earliest of the old consumers, on every platform,
         * WKWebView included (which never fired the cross-document storage event).
         * `id` is one word from a FIXED set (the shell's nav ids); anything else is
         * dropped here and logged as "other" — no free text reaches the log or the push. */
        private static readonly string[] LAND_TAB_IDS = { "chats", "wallet", "apps", "contacts" };

        public void landOnTab(string id)
        {
            if (P1Perf.enabled)
            {
                // ★ P-1 (#1127) — TEMPORARY, retire with the [P1] set: the id only when it is [a-z0-9]{1,12}.
                P1Perf.line("landtab " + (id != null && System.Text.RegularExpressions.Regex.IsMatch(id, "^[a-z0-9]{1,12}\\z") ? id : "other") + " recv");
            }
            if (id == null || Array.IndexOf(LAND_TAB_IDS, id) < 0)
            {
                Logging.warn("landOnTab: unknown tab id (other) — ignored");
                return;
            }
            Utils.sendUiCommand(this, "landOnTab", id);
        }

        public override void onOverlayClosed(SpixiContentPage overlay)
        {
            if (overlay is SettingsPage)
            {
                /* ★ S20I #46 r1 (security MINOR-1): a closed Account page is parked HIDDEN (#315) — it is no longer on
                 * screen, so the address moment must wait again until the next present (onOverlayPresented sets it) */
                ((SettingsPage)overlay).shownToUser = false;
                // Same refresh the (push-era) fromSettings branch below does.
                Utils.sendUiCommand(this, "setTheme", ThemeManager.getResolvedAppearanceName());
                Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(IxianHandler.localStorage.getOwnAvatarPath()));   // X1
                // #245: drop the rail's Account highlight back to the real in-page tab.
                // (★ Session I: the [PAINTDIAG] account-closed stamp retired with its set; the
                // flash it measured is closed by the L14 cover handshake — onCoverHandoff below.)
                Utils.sendUiCommand(this, "onSettingsClosed");
                UIHelpers.shouldRefreshContacts = true;
                fromSettings = false;
            }
            else if (overlay is SingleChatPage)
            {
                fromChat = false;
                // N49 (#370, #369 F5): drop the chats-list row highlight when the
                // conversation closes — it stayed tinted for the whole session.
                // Tag-replace ordering (the N24/AppDetailsPage branch below): switching
                // conversations closes the OLD chat AFTER the new one presented and
                // pushed its own highlight — clear only when NO conversation remains.
                if (!SpixiContentPage.getOverlayPages().Exists(p => p is SingleChatPage))
                {
                    Utils.sendUiCommand(this, "selectChat", "");
                }
                // #247: a conversation's info pane has no life of its own — closing
                // the chat closes it (no dirty state; commits are per-action).
                // ★ S9 A3 #1179 (a): not while the pane is following a switch to a chat that is open (the tag-replace closes
                // the OLD chat after the new one presented) — the new pane's own tag-replace closes the old pane.
                string? followed = infoPaneFollow.target;
                bool followChatOpen = followed != null
                    && SpixiContentPage.getOverlayPages().Exists(p => p is SingleChatPage scf && scf.friend != null && scf.friend.walletAddress.ToString() == followed);
                if (infoPaneFollow.closesPanesOnChatClose(followChatOpen))
                {
                    endInfoPaneFollow();
                    closeContactDetailsOverlays();
                }
                // #334 iOS-64: the chat flushed its draft to localStorage on the way
                // out, but home only re-reads drafts at a STRUCTURAL row rebuild —
                // without this the "Draft:" excerpt lagged until the next natural
                // flush (~10s+). Same one-liner the SettingsPage branch above ships.
                UIHelpers.shouldRefreshContacts = true;
                /* #902 (the #46 loop over #897, MINOR): before #897 a conversation closed only
                 * because the user closed it, on the chats list. The tab sweep now closes one
                 * while the user is ARRIVING on Wallet or Apps — and the "rate the app" prompt
                 * and the chats-list frame probe both rode that close. A prompt over the
                 * wallet the user just opened is wrong, and a probe labelled
                 * `chats-after-close` that measures 600 ms of the WALLET tab poisons the very
                 * number the pre-warm decision (#864) waits on. Both want the chats list on
                 * screen. The spare warm below is deliberately NOT gated: skipping it makes
                 * the next conversation open cold, and whether it costs the wallet's paint
                 * anything is unmeasured (#294). */
                bool chatsListOnScreen = currentTab == "tab1" && !homeShellTakeoverOpen;   // r2: the L6 hand-off closes a chat on tab1 UNDER a full-shell takeover — the same predicate the hero colour already uses
                if (SpixiFlags.S20G && fromSettings)
                {
                    chatsListOnScreen = false;   // ★ S20G F-1: closed for the Account overlay (onSettings) — the chats list is not on screen
                }
                if (chatsListOnScreen)
                {
                    checkForRating();
                }
                /* ★ Session O [CDPERF] — TEMPORARY. The pre-warm's BEFORE number (prewarm-chat-spec
                 * §4 row 1, #780's one warning): the 600 ms after a conversation closes is when the
                 * user scrolls the chats list, and it is where warm() is scheduled (Session P, below
                 * in the same guard). The same probe the present uses, started HERE, reports the
                 * list's frame drops before the pre-warm existed — and now after it, from the same
                 * line. Only when no conversation remains (a tag-replace close would measure the
                 * NEW chat instead). Fixed words + integers. Retire with the [CDPERF] set. */
                if (!SpixiContentPage.getOverlayPages().Exists(p => p is SingleChatPage))
                {
#if ANDROID
                    try
                    {
                        if (chatsListOnScreen)   // #902: the label says CHATS — measure only the chats list
                        {
                            SingleChatPage.CdperfFrameProbe.start(System.Diagnostics.Stopwatch.StartNew(), "chats-after-close");
                        }
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("[CDPERF] chats-after-close probe failed to start: " + ex.GetType().Name);
                    }
#endif
                    /* ★★ Session P — TRIGGER A of the pre-warm (prewarm-chat-spec §2): the
                     * conversation closed and none remains → warm the next spare on IDLE, after
                     * the close animation, never synchronously on the close (#780's one warning
                     * is jank moved onto the chats list; the probe above measures exactly that
                     * window, before and after). Same guard as the probe on purpose: a
                     * tag-replace close would warm while the NEW chat is presenting. */
                    scheduleChatSpareWarm(CHAT_SPARE_WARM_AFTER_CLOSE_MS);
                }
            }
            else if (overlay is AppDetailsPage)
            {
                // N24: drop the apps-tab row highlight when the details pane closes.
                // Tag-replace ordering (the ContactDetails branch below): the OLD pane
                // closes AFTER its replacement presented — clear only when NO details
                // pane remains, or a replace would wipe the highlight the new pane
                // just pushed. Narrow closes push a harmless no-op clear.
                if (!SpixiContentPage.getOverlayPages().Exists(p => p is AppDetailsPage))
                {
                    Utils.sendUiCommand(this, "selectApp", "");
                }
            }
            else if (overlay is ContactDetails)
            {
                infoPaneCol2Pending = false;
                // Collapse the info column only when NO info pane remains open — a
                // "chatinfo" tag-replace closes the OLD pane AFTER the new one
                // presented (and re-expanded the column for itself).
                if (!SpixiContentPage.getOverlayPages().Exists(p => p is ContactDetails))
                {
                    infoPaneCol2Open = false;
                    infoPaneCol2Page = null;   // ★ #1166 lever 7
                    setInfoColumnNow(0);       // ★ #1166 lever 7: stops a running column motion first
                }
            }
        }

        // Unit 6 (#247): presentation-time pin of the chat-info pane. The overlay was
        // staged full-span with a leading margin (real width during load); NOW — in the
        // same main-thread frame it became visible — pin it to col 2 and expand the
        // column, so the pane appears fully painted with zero empty-strip frames.
        // Room is re-checked against the CURRENT window (it may have changed during the
        // load); no room anymore → the pane degrades to the full-span takeover.
        public override void onOverlayPresented(SpixiContentPage overlay)
        {
            if (overlay is SingleChatPage && isDesktopPlatform() && rightContent.IsVisible)
            {
                scheduleChatSpareWarm(CHAT_SPARE_WARM_AFTER_PRESENT_MS);   // ★ #1132 lever 3: trigger C (see the constant)
            }
            if (overlay is SettingsPage)
            {
                /* ★★ B7 (office walk #1084, Mac: Back from Contacts showed the Wallet before Account).
                 * The home shell holds its Contacts takeover on glass over the Back-to-Account hop
                 * until the Account page is really visible — this is that moment (fresh present AND
                 * the parked re-present, representParkedOverlay). A fixed verb, no payload. */
                Utils.sendUiCommand(this, "onSettingsShown");
                /* ★ S20I (P32): the Account page is on screen NOW — the address moment may be granted from here on, and the
                 * page re-reads its moment state (a warm page asked while hidden and was told to wait) */
                if (SpixiFlags.S17Moments && SpixiFlags.S20AddrHelp)
                {
                    ((SettingsPage)overlay).shownToUser = true;
                    SMoments.pushTo(overlay);
                }
                return;
            }
            if (overlay is SingleChatPage presentedChat)
            {
                /* ★ #1093 (Damir, Android: FAB → contact flashed the chats list): the home shell holds its
                 * FAB picker over the chat open until the conversation is visible — this is that moment.
                 * A fixed verb, no payload; a no-op in the shell when nothing is held. */
                Utils.sendUiCommand(this, "onChatShown");
                // N49 (#370): the chats-list row highlight is pushed at PRESENT time —
                // the one moment the conversation provably exists (the N24/A-1 grammar;
                // the old push at the pushPageLoaded call site could highlight a row
                // whose staged page was dropped). WIDE only (loop r2 F-1): on a phone
                // the takeover's CLOSE ANIMATION reveals the list BEFORE the clear
                // lands, so an unconditional stamp painted the just-left row tinted
                // for the whole slide-out — and cost two render passes per open.
                // (Named presentedChat, not scp — a lambda at the end of this method
                // already declares scp; the shadow would be CS0136.)
                if (rightContent.IsVisible)
                {
                    Utils.sendUiCommand(this, "selectChat", presentedChat.friend.walletAddress.ToString());
                }
                followInfoPane(presentedChat);   // ★ S9 A3 #1179 (a)
                return;
            }
            if (overlay is AppDetailsPage)
            {
                // N24 (loop A-1): the apps-tab row highlight is pushed at PRESENT
                // time — the one moment the pane provably exists. A drop before
                // present (lock in place, preload staging) now simply never
                // highlights. Narrow presents push too: the takeover covers the
                // list, so the stamp is invisible there and the close clears it.
                Utils.sendUiCommand(this, "selectApp", ((AppDetailsPage)overlay).selectedAppId);
                return;
            }
            if (!(overlay is ContactDetails))
            {
                return;
            }
            if (!infoPaneCol2Pending)
            {
                // Loop fix A-1 (MAJOR): a col-1/full-span info pane presented while a
                // PREVIOUS col-2 pane is still expanded (the "chatinfo" tag-replace is
                // about to close it) — the new pane does NOT own col 2, and the old
                // pane's onOverlayClosed will see "a ContactDetails remains" and skip
                // the collapse. Collapse it here, or the empty 360px column stays.
                if (infoPaneCol2Open)
                {
                    infoPaneCol2Open = false;
                    infoPaneCol2Page = null;   // ★ #1166 lever 7
                    setInfoColumnNow(0);       // ★ #1166 lever 7: stops a running column motion first
                }
                return;
            }
            // ★ #1166 lever 7: the fit test (wide · the open chat is the target · room) moved into infoPaneFitsCol2 —
            // the same copy revealStage's entry query read a moment ago, BEFORE the flag is consumed here.
            bool wide = rightContent.IsVisible;
            ContactDetails cd = (ContactDetails)overlay;
            bool willSlide = overlayColumnMotion(overlay, true, out _) != ColumnMotion.None;   // what revealStage was told
            infoPaneCol2Pending = false;
            infoPaneSwapNoMotion = false;   // ★ S9 A3 #1179 (a): consumed — the swapped pane snaps to the width the column already has
            if (infoPaneFollow.onPanePresented(cd.friendAddressString()))   // ★ #46 r1 (MAJOR-1): step (3) — the follow is done
            {
                infoPaneFollowFrom = null;
            }
            if (infoPaneFitsCol2(cd, out double paneW))
            {
                SpixiContentPage.rehomeOverlay(overlay, 2);
                infoPaneCol2Open = true;
                infoPaneCol2Page = cd;
                if (willSlide)
                {
                    /* ★ #1166 lever 7: the column moves on the slide clock (InfoPaneMotion) — it no longer snaps to the
                     * pane width in this frame. The [P1] `infopane open` line + `frames infopane` come from here. */
                    animateInfoColumn(true, paneW, cd);
                }
                else
                {
                    setInfoColumnNow(paneW);   // a stage that did not slide (no motion asked) gets today's snap
                    SpixiContentPage.releaseStageWidth(cd);
                    if (P1Perf.enabled)
                    {
                        P1Perf.line("infopane col w=" + (long)Math.Round(paneW));   // ★ P-1 (#1127) — TEMPORARY
                        P1Perf.framesAfter("infopane");
                    }
                }
            }
            else
            {
                // #248 degrade grammar: on a WIDE window the info covers only the
                // conversation region (col 1, the detail slot); narrow = full span.
                SpixiContentPage.rehomeOverlay(overlay, wide ? 1 : -1);
                SpixiContentPage.releaseStageWidth(overlay);   // ★ #1166 lever 7 belt: never leave a pinned width outside col 2
                // A-1 family: this pane no longer owns col 2 — if a replaced col-2
                // pane left the column expanded, collapse it.
                if (infoPaneCol2Open)
                {
                    infoPaneCol2Open = false;
                    infoPaneCol2Page = null;   // ★ #1166 lever 7
                    setInfoColumnNow(0);       // ★ #1166 lever 7: stops a running column motion first
                }
            }
        }

        /** ★ #1107 (#46 r3 R3-2): Downloads "Show in chat" — the Account pane leaves (its own save-if-dirty exit) so the
         *  conversation, which may already be open UNDER it on a wide window, is the one the user sees. */
        public void exitAccountForChat()
        {
            MainThread.BeginInvokeOnMainThread(() => requestSettingsOverlayExit());
        }

        // Unit 2 (#240): ask an open Account overlay to EXIT ITSELF — the shell runs
        // its save-if-dirty path (ixian:save/ixian:back → SettingsPage pops → the
        // overlay closes). Direct closeOverlay would discard held nickname/avatar/lock
        // edits. A shell that never booted has nothing to save → close it directly.
        private void requestSettingsOverlayExit()
        {
            foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
            {
                if (p is SettingsPage sp)
                {
                    if (sp.pageLoaded)
                    {
                        Utils.sendUiCommand(sp, "onExitRequest");
                    }
                    else
                    {
                        // #340 audit (B-MAJOR-1, scenario B): this branch closes the Account
                        // WITHOUT going through the shell, so SettingsPage's own ixian:back /
                        // onSaveSettings sweep never runs. pageLoaded is cleared synchronously
                        // by reload(), and an OS theme flip reloads every overlay
                        // (UIHelpers.reloadAllPages) — so "Account open with the password pane
                        // up, theme flips, user taps a tab" lands HERE and would strand the
                        // password pane over the next tab. Sweep before removing.
                        sp.closeSublevelOverlays();
                        removePage(sp);   // wedged/never-booted shell: nothing to save
                    }
                    return;
                }
            }
        }

        protected override bool OnBackButtonPressed()
        {
            // #230: while a lock is shown in place, HomePage is still the CurrentPage —
            // swallow back entirely (the lock's own OnBackButtonPressed never runs).
            if (SpixiContentPage.hasModalOverlay())
            {
                return true;
            }
            // Q4-③ (#270): while the native call RING covers the window, back must
            // not navigate the app underneath — Accept/Decline/timeout are the
            // exits (the in-call BAR strip does NOT swallow back; the app is live).
            if (CallPage.isRingPresented())
            {
                // ★ #1074 (#46 r1 MINOR-7): back still never navigates under the ring, but it is
                // handed to the call shell, which closes an open decline-with-message sheet
                // (the ring itself cannot be dismissed — no local verb exists).
                CallPage.forwardBackToShell();
                return true;
            }
            // ★ #1074: back on the EXPANDED call screen minimises it to the card (the
            // Android dialer rule) — it never navigates the app under a full-window call.
            if (CallPage.minimiseOnBack())
            {
                return true;
            }
            // Unit 2 (#240) close-audit: an Account overlay holds uncommitted edits —
            // route back THROUGH the shell (takeover→hub, hub→save-if-dirty exit),
            // exactly like SettingsPage.OnBackButtonPressed did when it was pushed.
            // (Pre-existing #225 gap fixed: closeTopOverlay bypassed the save path.)
            if (SpixiContentPage.getTopOverlay() is SettingsPage sp && sp.pageLoaded)
            {
                Utils.sendUiCommand(sp, "onBack");
                return true;
            }
            // N50 (#370, #369 F5): a ContactDetails overlay with an open SHELL
            // overlay (the remove-blocked modal, a member sheet) consumes back
            // inside the shell first — closeTopOverlay below would pop the whole
            // page from under the modal. Same slot as the SettingsPage route
            // above; the shell self-heals a stale flag (cdBack re-syncs).
            if (SpixiContentPage.getTopOverlay() is ContactDetails cd && cd.pageLoaded && cd.shellOverlayOpen)
            {
                Utils.sendUiCommand(cd, "cdBack");
                return true;
            }
            // N51: a chat conversation is a HomePage OVERLAY on mobile (#225), so its
            // own OnBackButtonPressed never runs — with an overlay.js sheet (attach/
            // share/menu), the hand-rolled channel selector or select mode open in
            // the chat shell, closeTopOverlay below would pop the WHOLE
            // SingleChatPage from under it. Same slot as the ContactDetails route
            // above; the shell self-heals a stale flag (chatBack re-syncs). Var name
            // deliberately NOT scp (the CS0136 lesson, loop A-1 #372).
            // ★ #715: any other overlay with its own shell back level (Downloads, App details —
            // the Session F routes that never fired because the press lands HERE on mobile).
            if (SpixiContentPage.getTopOverlay() is SpixiContentPage topShell && topShell.routeShellBack())
            {
                return true;
            }
            if (SpixiContentPage.getTopOverlay() is SingleChatPage chatOverlay && chatOverlay.pageLoaded && chatOverlay.shellOverlayOpen)
            {
                Utils.sendUiCommand(chatOverlay, "chatBack");
                return true;
            }
            /* ★★ L8 — SWALLOW BACK WHILE A SLIDE-OUT IS STILL ON SCREEN.
             * The op leaves overlayStack at the START of its close, so a second press inside
             * the 220 ms animation finds nothing above and would fall through to `base` —
             * which BACKGROUNDS THE APP while the panel is visibly still there. The
             * InputTransparent guard on the stage cannot help: Android's back button never
             * consults the visual tree. This must sit BEFORE the shell-takeover route as
             * well, or the press would instead close a takeover the user cannot see.
             *
             * ★★ #46 loop O (MAJOR-1) — THIS SWALLOW MUST SIT ABOVE closeTopOverlay.
             * The swallow was below closeTopOverlay before. closeTopOverlay returns false
             * only when the overlay stack is EMPTY, so the swallow was reachable only with
             * an empty stack. Chat info never opens over an empty stack: on mobile the
             * conversation is itself a HomePage overlay (#225) and chat info stacks on top
             * of it, so the stack is [chat, chatinfo]. Press one removed chatinfo at t=0 and
             * started the 220 ms slide. Press two, inside that slide, found chat on top and
             * closed the CONVERSATION instantly. The info panel then finished its slide
             * across a bare chats list. popToRootAsync refuses to make that same state:
             * SpixiContentPage.popToRootAsync sets `bool slideTop = overlays.Count == 1;`
             * for exactly this reason. Hardware back must agree with it.
             *
             * ⚠ The swallow stays BELOW the SettingsPage, ContactDetails and SingleChatPage
             * shell routes above. Those routes read the layer that is still on the stack and
             * give the press to that page's own shell. A slide-out above them does not make
             * their press ours to eat.
             *
             * ⚠ The counter is time-bounded (SLIDE_OUT_MAX_SECONDS = 1 s), so a slide that
             * never completes cannot deaden back for the rest of the session. */
            if (SpixiContentPage.isOverlaySlidingOut())
            {
                return true;
            }
            // #225: hardware/host back closes the top NATIVE overlay first.
            // #337 audit MAJOR (AND-29 r3): this must run BEFORE the shell-takeover
            // branch — native overlays (chat, ContactDetails, formpane, txdetail)
            // always render ABOVE the home WebView, and the directory takeover
            // DELIBERATELY stays open under a pushed ContactDetails/ContactNewPage
            // (back-from-details must land on the directory). With the old order the
            // first back inside the details page invisibly closed the directory
            // underneath and the visible page ignored the press.
            // ★★ L8: hardware back is a BACK gesture, so it slides the top overlay out
            // when that overlay slid in (chat info). Before this, only the shell's own
            // Back button reached the animated path and Android back flipped instantly.
            if (SpixiContentPage.closeTopOverlay(true))
            {
                return true;
            }
            // AND-29 (#336): a WebView-internal home takeover (contacts/new-chat,
            // wallet Receive/Send) or an overlay.js sheet is open — it is NOT a
            // native overlay, so base would miss it and EXIT THE APP. Route back
            // into the shell to close it (state pushed via ixian:homeoverlay).
            if (homeShellOverlayOpen)
            {
                Utils.sendUiCommand(this, "homeBack");
                return true;
            }
#if ANDROID
            /* ★ S13 (#1277, Damir): Back on the chats list sends Spixi to the BACKGROUND instead of finishing the activity
             * (WhatsApp / Telegram behaviour). Finishing it destroyed MainActivity (walk recording 09:53: "MainActivity destroyed"),
             * and the next start showed Android's stale snapshot of the last chat, then the home boot skeleton. The task stays,
             * so the next open resumes the same activity. Fallback: the old exit if there is no activity to move. */
            try
            {
                global::Android.App.Activity? act = Microsoft.Maui.ApplicationModel.Platform.CurrentActivity;
                if (act != null && act.MoveTaskToBack(true))
                {
                    return true;
                }
            }
            catch (Exception ex)
            {
                Logging.warn("back to background failed: " + ex.GetType().Name);
            }
#endif
            return base.OnBackButtonPressed();
        }

        protected override void OnAppearing()
        {
            if (fromSettings)
            {
                fromSettings = false;
                // Round 2 (Damir F5 "saving flickers"): do NOT full-reload index.html
                // here — combined with onSaveSettings' own home reload this DOUBLE-
                // booted Home in front of the user on every Account exit. Refresh via
                // pushes instead: theme (idempotent re-assert, covers a pick made
                // while Home was covered/detached), own avatar, and a contacts
                // re-flush. A LANGUAGE change still full-reloads Home — triggered at
                // save time in SettingsPage (strings are baked into the page).
                Utils.sendUiCommand(this, "setTheme", ThemeManager.getResolvedAppearanceName());
                Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(IxianHandler.localStorage.getOwnAvatarPath()));   // X1
                UIHelpers.shouldRefreshContacts = true;
            }
            else if (fromChat)
            {
                fromChat = false;
                // #334 iOS-64: push-fallback twin of the onOverlayClosed branch —
                // non-overlay presentations otherwise keep the stale draft excerpt.
                UIHelpers.shouldRefreshContacts = true;
                checkForRating();
            }
            base.OnAppearing();
        }

        /* ★ N70 (#402): ask UpdateVerify to check again, now that there is a network.
         *
         * Core owns the checker and exposes only start()/stop(), so the re-arm is a
         * stop-then-start: stop() interrupts the sleeping loop thread and start() spawns
         * a fresh one, which checks IMMEDIATELY before sleeping the period again. Core is
         * read-only for us — no change there.
         *
         * Two guards that are not optional:
         *   · only when the last answer was an ERROR. `ready && error` is exactly the
         *     "we tried and could not reach the server" state, which is what a start-
         *     offline session leaves behind. A successful check must never be thrown away
         *     and restarted for a passing network blip.
         *   · OFF THIS THREAD. stop() ends in Thread.Join(), and the loop may be parked
         *     inside a blocking HTTP wait where an Interrupt does nothing — joining there
         *     could stall for the HTTP timeout. This runs on Node.updateUILoop's tick, so
         *     a stall would starve chats, wallet and apps together. Task.Run keeps it off.
         * One-shot per session either way: a re-arm that fails must not retry every tick. */
        /** @return true when the edge is SETTLED (re-armed, already re-armed, or a good
         *  answer exists); false only while the first check is still in flight. */
        private bool rearmUpdateCheck()
        {
            if (updateCheckRearmed)
            {
                return true;
            }
            if (!UpdateVerify.ready && !UpdateVerify.error)
            {
                return false;   // never answered yet — keep the edge, re-check next tick
            }
            if (!UpdateVerify.error)
            {
                return true;    // already has a good answer; nothing to re-arm
            }
            updateCheckRearmed = true;
            Task.Run(() =>
            {
                try
                {
                    UpdateVerify.stop();
                    UpdateVerify.start();
                    Logging.info("Update check re-armed after the network came back (N70).");
                }
                catch (Exception e)
                {
                    Logging.warn("Update check re-arm failed: " + e);
                }
            });
            return true;
        }

        private string checkForUpdate()
        {
            if (!UpdateVerify.ready && !UpdateVerify.error) return "(checking)";
            if (UpdateVerify.ready)
            {
                if (UpdateVerify.error) return "(error)";
                return UpdateVerify.serverVersion;
            }
            return "(not checked)";
        }

        /* ★ F6 probe helper. These are ULONG block heights, and a phone is routinely a
         * block AHEAD of what peers report — so a bare `target - current` UNDERFLOWS to
         * ~1.8e19 exactly in the state F6 is suspected to involve, which would have made
         * the log actively misleading rather than merely noisy. #453 caught the same
         * class in the caught-up TEST; this is the same rule applied to the diagnostic.
         * Signed-looking output, never an unsigned subtraction in the wrong direction. */
        private static string blockGap(ulong target, ulong current)
        {
            if (target == 0 || current == 0)
            {
                return "n/a";
            }
            return target >= current
                ? (target - current).ToString()
                : "-" + (current - target).ToString();
        }

        private void checkForRating()
        {
            if (DeviceInfo.Platform == DevicePlatform.Android || DeviceInfo.Platform == DevicePlatform.iOS)
            {
                if (Preferences.Default.ContainsKey("rating_action"))
                {
                    string resp = Preferences.Default.Get("rating_action", "show");
                    if (resp.Equals("show", StringComparison.Ordinal))
                    {
                        Utils.sendUiCommand(this, "showRatingPrompt");
                    }
                }
            }
        }

        // Adds and filters a new contact status to the cache
        // Can be called from any thread
        public void setContactStatus(Address address, bool online, int unread, string excerpt, long timestamp)
        {
            // Cache and filter contact status changes to reduce cpu usage with many notifications
            lock (contactStatusCache)
            {
                bool _alreadyInCache = false;
                int i = 0;
                for (i = 0; i < contactStatusCache.Count; i++)
                {
                    contactStatusCacheItem cacheItem = contactStatusCache[i];
                    if (cacheItem.address.SequenceEqual(address))
                    {
                        // Update the cached status to the latest message
                        if (timestamp > cacheItem.timestamp)
                        {
                            cacheItem.timestamp = timestamp;
                            cacheItem.unread = unread;
                            cacheItem.online = online;
                            cacheItem.excerpt = excerpt;
                        }
                        else if (timestamp == 0)
                        {
                            // iOS-8/11/31 leg B(ii): timestamp 0 is the DISPLAY-ONLY push
                            // (loadMessages zeroing the unread count, presence ticks) — it
                            // carries no new message, so it can never win a `>` comparison
                            // against an existing entry and was dropped outright. That is why
                            // opening a chat cleared nothing: the zero never reached the list.
                            // Apply the live fields, keep the entry's own excerpt/timestamp.
                            cacheItem.unread = unread;
                            cacheItem.online = online;
                        }
                        // iOS-8/11/31 leg B(i): contactStatusCacheItem is a STRUCT, so the
                        // line above took a COPY — every mutation here was written to that copy
                        // and thrown away, and updateContactStatus went on pushing the ORIGINAL
                        // cached values. Write it back.
                        contactStatusCache[i] = cacheItem;
                        // Already in cache, break to minimize processing
                        _alreadyInCache = true;
                        break;
                    }
                }

                // If not found in cache, add this message
                if (!_alreadyInCache)
                {
                    contactStatusCacheItem cacheItem = new contactStatusCacheItem();
                    cacheItem.address = address;
                    cacheItem.online = online;
                    cacheItem.unread = unread;
                    cacheItem.excerpt = excerpt;
                    cacheItem.timestamp = timestamp;
                    contactStatusCache.Add(cacheItem);
                }
            }

        }
        // Updates the status for all entries in the contact status cache
        // Called from a UI thread
        public void updateContactStatus()
        {
            lock (contactStatusCache)
            {
                // Go through each cache item and perform the status update
                foreach (contactStatusCacheItem cacheItem in contactStatusCache)
                {
                    Utils.sendUiCommand(this, "setContactStatus", cacheItem.address.ToString(),
                        cacheItem.online.ToString(), cacheItem.unread.ToString(), cacheItem.excerpt, cacheItem.timestamp.ToString());
                }
                // Clear the contact status cache
                contactStatusCache.Clear();
            }
        }

        public override void reload()
        {
            // #340 (C-MAJOR-1): the rows die with the document. Don't wait for the fresh
            // one to say ixian:onload — if that handshake is lost the apps tab never heals.
            appsPushedToShell = false;
            System.Threading.Interlocked.Increment(ref txDocGen);   // ★ #1132 lever 2: the wallet rows die with it too (A-N5 generation)
            avatarLedger.reset();   // ★ #1166 P-04: and the avatars it was sent
            // ★ D-20 (#357): the connectivity warning dies with the document too — reset its
            // latch so the next updateScreen tick re-pushes "Connecting…" while offline.
            warningDisplayed = false;
            base.reload();
            removeDetailContent();
        }

        // #285: language re-bake — regenerate ONLY the home shell. Unlike reload(),
        // the detail pane is left alone: the language pick that calls this is hosted
        // IN the detail pane (Account settings; nuking it would clobber the #274
        // picker restore), and live chat panes re-localize via their own reload().
        public void reloadShell()
        {
            suppressNextTabOverlayExit = true;
            // #288 review (break-my-verdict): two language picks inside the ~5 s belt
            // window are ONE TAP apart — the #274 stash returns the user straight back
            // ONTO the Language picker. Without this epoch, belt #1's clear disarms pick
            // #2's flag, its boot echo runs the exit sweep, and the Account pane is torn
            // down mid-pick: exactly the #285 round-2 bug this flag exists to prevent.
            int gen = ++reloadShellGen;
            appsPushedToShell = false;   // #340 (C-MAJOR-1): same as reload(), which this bypasses
            System.Threading.Interlocked.Increment(ref txDocGen);   // ★ #1132 lever 2: same (A-N5 generation)
            avatarLedger.reset();        // ★ #1166 P-04: same
            warningDisplayed = false;    // ★ D-20 (#357): language re-bake ate "Connecting…" while offline (Damir 2026-08-16)
            base.reload();
            // Belt (F5 2026-07-29): the reload's re-populate burst rides ONE
            // Navigated→readyState flush; on WinUI that can race the fresh document
            // and strand the message queue → an empty (but correctly-localized)
            // shell. If the latch is still down after the boot window, re-drive it
            // (webViewNavigated → readyState poll → queue flush), then re-arm the
            // refresh flags so the 1 Hz updateScreen pass re-pushes chats + avatar
            // (balance re-pushes every tick anyway; tab2/tab3 load on open, Fix #8).
            _ = System.Threading.Tasks.Task.Run(async () =>
            {
                await System.Threading.Tasks.Task.Delay(1500);
                if (!pageLoaded)
                {
                    // must run on the UI thread: webViewNavigated → applyPlatformPageChrome
                    // touches native layout properties.
                    // #288 review: re-check the latch INSIDE the lambda (the page can finish
                    // loading in the marshalling gap → a second webViewNavigated on an
                    // already-booted page) and LOG the failure — a silent catch here means
                    // the empty-shell symptom this belt exists to rescue comes back with no
                    // diagnostic whatsoever.
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try { if (!pageLoaded) { webViewNavigated(this, null); } }
                        catch (Exception ex) { Logging.error("reloadShell belt re-drive failed: " + ex.Message); }
                    });
                    await System.Threading.Tasks.Task.Delay(500);
                }
                UIHelpers.shouldRefreshContacts = true;
                UIHelpers.refreshAppRequests = true;
                Node.changedSettings = true;   // re-push avatar on the next tick
                await System.Threading.Tasks.Task.Delay(3500);
                UIHelpers.shouldRefreshContacts = true;   // second pass if the first raced the boot
                // #288 review: the tab1-echo suppression must never outlive this window. A
                // shell that failed to boot emits no echo, and a latched flag would make the
                // NEXT genuine tab switch skip the whole exit sweep. Epoch-guarded (see the
                // gen capture above) so this clear can only ever disarm ITS OWN reload.
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    if (gen == reloadShellGen) { suppressNextTabOverlayExit = false; }
                });
            });
        }

        public void removeDetailContent(bool setDefault = true)
        {
            if (detailContent != null)
            {
                detailContent.Dispose();
                detailContent = null;
            }

            if (setDefault)
            {
                bool hadDefault = defaultDetailContent != null;   // ★ perfb1 P-13
                if (defaultDetailContent != null)
                {
                    defaultDetailContent.Dispose();
                }

                if (EmptyDetailRules.rebuild(SpixiFlags.PhoneNoEmptyDetail, phoneForEmptyDetail(), hadDefault))
                {
                    defaultDetailContent = new EmptyDetail();
                    rightContent.Content = defaultDetailContent.Content;
                }

                Utils.sendUiCommand(this, "selectChat", "");
            }
        }

        // Spixi Mini Apps logic

        private void loadApps(bool forceRefresh)
        {
            // #340 (C-MAJOR-1a): serialize. Two callers, two threads, no marshalling — the
            // UI thread on tab3 entry and Node.updateUILoop's tick via updateScreen. An
            // install sets shouldRefreshApps; if the user taps Apps inside the next second
            // both runs pass the gate and interleave, and the tick's clearApps lands between
            // the tap's addApp calls — the shell drops rows it had already been given.
            // Dedicated lock (not refreshLock) to stay out of the chats/contacts lock order.
            lock (appsPushLock)
            {
                if (!forceRefresh && !UIHelpers.shouldRefreshApps && !AppIconReencode.takeReady())
                {
                    return;
                }
                if (detailContent != null)
                {
                    detailContent.updateScreen();
                }
                bool listChanged = UIHelpers.shouldRefreshApps;   // ★ S11 F (#1262): read before the reset (the chat-page reload below)
                UIHelpers.shouldRefreshApps = false;
                // ★ S11 A2 (#1263, R1-m2): the document these rows are for — read BEFORE clearApps (the wallet's A-N5 rule)
                int appsGenAtPush = System.Threading.Volatile.Read(ref txDocGen);

                Utils.sendUiCommand(this, "clearApps");

                var apps = Node.MiniAppManager.getInstalledApps();
                lock (apps)
                {
                    foreach (var app_arr in apps)
                    {
                        MiniApp app = app_arr.Value;
                        string icon = Node.MiniAppManager.getAppIconPath(app.id);
                        if (icon == null)
                        {
                            icon = "";
                        }
                        icon = MacfixaFlags.AppIconReencode ? AppIconReencode.homeIcon(app.id, icon) : Utils.imageToDataUri(icon);   // X1
                        Utils.sendUiCommand(this, "addApp", app.id, app.name, icon, app.publisher, app.hasCapability(MiniAppCapabilities.SingleUser).ToString(), app.hasCapability(MiniAppCapabilities.MultiUser).ToString());
                    }
                }

                // #340 (C-MAJOR-1b/MINOR-1): AFTER the loop, and only if this document could
                // actually receive it. sendMessage queues while the page is unloaded and
                // Dispose() drops that queue — latching on a push that was queued and then
                // discarded is what makes an empty apps tab permanent.
                // ★ S11 A2 (#1263, R1-m2): …and only if the document is still the one the burst was for. A reload during
                // the burst (onLoaded / reload / reloadShell reset the latch and bump txDocGen) must not be re-latched by
                // the OLD burst finishing after it — the fresh document would never be fed (walletLatchAfterBurst's rule).
                appsPushedToShell = S11AppsRules.appsLatchAfterBurst(pageLoaded, appsGenAtPush, System.Threading.Volatile.Read(ref txDocGen));

                // ★ #506③: the end of the apps burst — see the note in loadTransactions.
                // AFTER appsPushedToShell for the same reason that latch is set here: this
                // is the point at which every row really has been handed over.
                Utils.sendUiCommand(this, "clearAppsDone");

                /* ★ S11 F (#1262): the pre-push feeds a fresh HOME document an UNCHANGED list — the chat pages hold nothing
                 * stale, and reloadScreen() (loadApps + loadMessages) ~2 s after boot would re-flush a chat the user may
                 * already be reading. A changed list (an install / uninstall raised shouldRefreshApps) still reloads them. */
                if (S11AppsRules.reloadChatPages(listChanged, AppIconReencode.tookReady() || appsPrePushing))
                {
                    foreach (var p in Utils.getChatPages())
                    {
                        p.reloadScreen();
                    }
                }
            }
        }

        private void onStartApp(string appId)
        {
            MiniAppPage miniAppPage = new MiniAppPage(appId, IxianHandler.getWalletStorage().getPrimaryAddress(), null, Node.MiniAppManager.getAppEntryPoint(appId));
            miniAppPage.accepted = true;
            Node.MiniAppManager.addAppPage(miniAppPage);

            MainThread.BeginInvokeOnMainThread(() =>
            {
                Navigation.PushAsync(miniAppPage, Config.defaultXamarinAnimations);
            });
        }

        /* `ixian:startappwith:<appId>:|<addr>` — the REDESIGNED multi-user app
         * launch (Damir 2026-08-13). The shipped `ixian:startAppMulti:` verb carries
         * NO target, so it answered by pushing the legacy WalletRecipientPage — the
         * selector Damir is complaining about. The home shell now picks targets in
         * the SAME in-shell picker group creation uses (contacts-shell purpose 'app')
         * and hands the result here. Payload grammar mirrors `ixian:creategroup:`
         * (above) minus the blind+name prefix; the CORE was lifted from the legacy
         * HandlePickAppMultiUserSucceeded (deleted with WalletRecipientPage, Session N)
         * minus its popPageAsync (there is no pushed page to pop — the picker is a
         * WebView takeover the shell closed itself before sending).
         * ★ SECURITY.md: WebView-supplied ADDRESSES only. Every one is resolved
         * against FriendList and dropped if it is not an existing friend/group;
         * nothing is signed or broadcast, no key/password/path crosses the bridge,
         * and each mini-app keeps its own WebView (#221).
         * Delta vs the legacy path: NONE behaviourally — the legacy picker consumed
         * addresses.First() only and so does this one (the shell's picker is
         * single-select on this path). The ONLY change Damir asked for is which
         * picker the user sees. The payload keeps the LIST grammar (and this handler
         * stays tolerant of a 1-element list) so a real multi-user launch needs no
         * new verb once MiniAppPage can host one — see the fan-out note below. */
        private void onStartAppWith(string payload)
        {
            string[] parts = payload.Split(new string[] { ":|" }, StringSplitOptions.None);
            if (parts.Length < 2 || parts[0].Length < 1)
            {
                Logging.error("startappwith: malformed payload.");
                return;
            }
            string appId = parts[0];
            List<Friend> targets = new();
            foreach (string a in parts[1].Split('|'))
            {
                if (string.IsNullOrWhiteSpace(a))
                {
                    continue;
                }
                try
                {
                    Friend? f = FriendList.getFriend(new Address(new ExtendedAddress(a).RoutingAddress));
                    if (f != null && !targets.Contains(f))
                    {
                        targets.Add(f);
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("startappwith: bad address: " + ex.GetType().Name);   // sweep G-3: no ex — the ctor formats the base58 into its message
                }
            }
            if (targets.Count < 1)
            {
                Logging.error("startappwith: no known target.");
                return;
            }
            // #340 audit (C-MINOR-3): the id has to name an app we actually have. MiniApp.id
            // comes verbatim out of a downloaded package's appinfo.spixi with no charset
            // validation, so an id containing the ":|" delimiter mis-splits — worst case
            // parts[0] is a truncated id and a real address lands in it, and we would send a
            // network app-invite plus a chat card for an app that does not exist, then open a
            // blank WebView (getAppEntryPoint returns null → "file://"). Also covers a plain
            // unknown/uninstalled id, which previously failed silently AFTER the invite.
            if (Node.MiniAppManager.getApp(appId) == null)
            {
                Logging.error("startappwith: unknown app id.");
                return;
            }

            try
            {
                // SINGLE target on purpose — do NOT fan this out over `targets`.
                // MiniAppPage still derives the session id from the app id alone
                // ("TODO randomize session id and add support for more users",
                // MiniAppPage.xaml.cs:48), relays outgoing data to its one
                // friendOrGroup (sendNetworkData) and drops inbound frames from
                // anyone else (hasUser). A second invitee would join a session the
                // host never talks to and whose data it silently discards. True
                // multi-user needs that MiniAppPage work FIRST; this is the one
                // place to change once it lands.
                Friend target = targets[0];
                byte[] session_id = onJoinApp(appId, target);

                var app_info = Node.MiniAppManager.getAppInfo(appId);
                var msg_id = StreamProcessor.sendAppRequest(target, appId, session_id, null, app_info);
                Node.addMessageWithType(msg_id, FriendMessageType.appSession, target.walletAddress, 0, app_info, true, null, 0, false);
            }
            catch (Exception ex)
            {
                Logging.error("startappwith failed: " + ex.GetType().Name);
            }
        }

        /* AppDetailsPage's multi-user launch has no contacts roster of its own — it
         * closes itself and asks THIS shell to run the pick (same picker, one
         * implementation). The shell answers with ixian:startappwith: above. */
        public void pickAppTargets(string appId)
        {
            if (string.IsNullOrEmpty(appId))
            {
                return;
            }
            Utils.sendUiCommand(this, "pickAppTargets", appId);
        }

        public byte[] onJoinApp(string appId, Friend friendOrGroup)
        {
            MiniAppPage miniAppPage = new MiniAppPage(appId, IxianHandler.getWalletStorage().getPrimaryAddress(), friendOrGroup, Node.MiniAppManager.getAppEntryPoint(appId));
            miniAppPage.accepted = true;
            Node.MiniAppManager.addAppPage(miniAppPage);

            MainThread.BeginInvokeOnMainThread(async () =>
            {
                await Task.Delay(200); // WinUI Crash fix
                await Navigation.PushAsync(miniAppPage, Config.defaultXamarinAnimations);
            });

            return miniAppPage.sessionId;
        }

        public async void onInstallApp(string appUrl, Friend? friendOrGroup)
        {
            MiniApp? app = await Node.MiniAppManager.fetch(appUrl);
            if (app == null)
            {
                return;
            }

            app.url = appUrl;

            MainThread.BeginInvokeOnMainThread(() =>
            {
                // Q1-① (#267): app details land in the DETAIL column on wide windows
                // (Damir F5: "Get app opened full screen"). Same routing + the same
                // "formpane" tag as newcontact/newapp, so add-app → app-details
                // tag-REPLACES cleanly (the #264-review dial). Narrow keeps the
                // full-span takeover. The install CONFIRM inside AppDetailsPage
                // stays a modal (#256 lock) — only the page presentation changes.
                closeContactDetailsOverlays();   // loop B-MINOR-1: no col-1 stacking
                pushPageLoaded(new AppDetailsPage(app, null, true, friendOrGroup), 4000, "formpane", rightContent.IsVisible ? 1 : -1);   // load-then-move (N3)
                // N24: the row highlight (selectApp) rides onOverlayPresented, NOT this
                // call site — pushPageLoaded can DROP a staged page (lock in place,
                // another preload staging) and a push here highlighted a row whose
                // pane never opened (loop A-1).
            });
        }

        private void onAppDetails(string appId)
        {
            // Q1-① (#267): same detail-column routing as onInstallApp above.
            closeContactDetailsOverlays();   // loop B-MINOR-1 (symmetry)
            pushPageLoaded(new AppDetailsPage(appId), 4000, "formpane", rightContent.IsVisible ? 1 : -1);   // load-then-move (N3)
            // N24: selectApp rides onOverlayPresented (loop A-1) — see onInstallApp.
        }

        private void onAcceptRequest(string address)
        {
            // CH2: mirrors SingleChatPage.onAcceptFriendRequest — approve + send the accept.
            // A full contacts refresh (shouldRefreshContacts) re-flushes loadChats, which
            // drops the friend from the requests feed (now approved) into the chat list.
            // ★ HANDOVER SWEEP A-5: the address rides the WebView URL, so it is parsed
            // inside a fence — a malformed token must never throw out of onNavigating
            // (the A-4 rule that the five sibling handlers below already keep). The log
            // names no token: an Address ctor error carries the base58 in its message.
            try
            {
                Friend friend = FriendList.getFriend(new Address(address));
                if (friend == null)
                {
                    return;
                }
                friend.approved = true;
                friend.handshakePushed = false;
                UIHelpers.shouldRefreshContacts = true;
                StreamProcessor.sendAcceptAdd(friend, true);
                writeConnectedLine(friend);
            }
            catch (Exception ex)
            {
                Logging.error("ixian:acceptRequest failed (malformed payload or address): " + ex.GetType().Name);
            }
        }

        /* ★ Session T — the shell-hosted add-contact screen's request.
         * Mirrors `onAcceptRequest` for the refresh: the core sets
         * `UIHelpers.shouldRefreshContacts`, and nothing here reloads by hand, because
         * that is how every other contact mutation on this page already behaves.
         * ⚠ This page must NOT pop (the `ixian:sendrequest:` rule) — the shell closes its
         * own panel when it gets the result. */
        private bool contactScanToShell = false;
        private bool appScanToShell = false;

        /* ★ Session T — the shell-hosted add-app screen. Both answer the shell with
         * `showUrlError` on failure (the same push app_new.html has always consumed) and
         * hand a success to AppDetailsPage.
         * ⚠ `replaces:` is NOT passed: there is no form PAGE to replace here — the form is
         * a panel inside this WebView, and the shell closes it when it opens the details.
         * The "formpane" tag and column keep the #256 M7 desktop routing. */
        private async void onShellFetchApp(string url)
        {
            MiniApp? app = null;
            string reason = "error";
            try
            {
                (app, reason) = await AppNewPage.fetchAppCoreWithReason(url);
            }
            catch (Exception ex)
            {
                Logging.error("ixian:fetch failed: " + ex.GetType().Name);
            }
            if (app == null)
            {
                Utils.sendUiCommand(this, "showUrlError", reason);   // ★ A4 (Session AD): the reason, appended
                return;
            }
            Utils.sendUiCommand(this, "closeAddApp");
            pushPageLoaded(new AppDetailsPage(app, null, true), 4000, "formpane", rightContent.IsVisible ? 1 : -1, revealDelayMs: 0);
        }

        private async void onShellSelectAppFile()
        {
            AppNewPage.PickedApp? picked = null;
            AppNewPage.PickAppOutcome outcome = AppNewPage.PickAppOutcome.Failed;
            try
            {
                (outcome, picked) = await AppNewPage.pickAppFileCore();
            }
            catch (Exception ex)
            {
                Logging.error("ixian:selectAppFile failed: " + ex.GetType().Name);
            }
            /* ★ Session T walk A12 — a dismissed picker is answered with SILENCE.
             * Damir: "it shows the link input with inline error of wrong link.. should just
             * go back". The panel sets no loading state for this verb and there is no page to
             * pop, so the correct answer is to send nothing at all and leave the screen
             * exactly as he left it. The error is reserved for a file that was actually
             * chosen and turned out not to be an app. */
            if (outcome == AppNewPage.PickAppOutcome.Cancelled)
            {
                return;
            }
            if (picked == null)
            {
                Utils.sendUiCommand(this, "showUrlError");
                return;
            }
            Utils.sendUiCommand(this, "closeAddApp");
            pushPageLoaded(new AppDetailsPage(picked.app, picked.filepath, true), 4000, "formpane", rightContent.IsVisible ? 1 : -1, revealDelayMs: 0);
        }

        private void onShellContactRequest(string address)
        {
            string? contactName = null;
            ContactNewPage.AddContactOutcome outcome;
            try
            {
                outcome = ContactNewPage.addContactCore(address, out contactName);
            }
            catch (Exception ex)
            {
                /* ⚠ No ex.Message and no payload (sweep G-3): Ixian-Core's Address
                 * constructor formats the whole base58 token into its exception text, and
                 * ixian.log is rendered by DevPage and shared in one tap. */
                Logging.error("ixian:request failed: " + ex.GetType().Name);
                Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("global-invalid-address-text"));
                return;
            }

            if (outcome == ContactNewPage.AddContactOutcome.Sent)
            {
                Utils.sendUiCommand(this, "onRequestResult", "1", "");
                return;
            }

            string msg = outcome == ContactNewPage.AddContactOutcome.SelfAddress
                ? SpixiLocalization._SL("contact-new-invalid-address-self-text")
                : outcome == ContactNewPage.AddContactOutcome.AlreadyContact
                    ? SpixiLocalization._SL("contact-new-invalid-address-exists-text")
                    : SpixiLocalization._SL("global-invalid-address-text");
            if (!SAddAgain.tryStart(this, address, outcome)) Utils.sendUiCommand(this, "onRequestResult", "0", msg);   // the "Add again" card: SAddAgain answers
        }

        /* ★ #434: the "you are now connected" line, written when the accept happens
         * LOCALLY. Every site that wrote it was on the INBOUND path
         * (StreamProcessor:337/:354/:368 — the other side accepting US), so accepting
         * an incoming request produced no line at all and the chat opened with nothing
         * in it. Damir found this on the R3 F5; it has been true since the flow was
         * built and is not an R3 regression — the shell renders the chip correctly the
         * moment a line exists.
         * ★ The COPY changed with it. "{0} has accepted your contact request" is FALSE
         * when you are the accepter, so a single direction-neutral sentence replaces it
         * in both directions (Damir's words) — new id `global-friend-request-connected`,
         * used at all five sites. The old id stays in the language files ONLY so chat
         * histories written before this build still render as a chip rather than
         * degrading to a plain bubble.
         * The id `new byte[] { 1 }` is the same fixed id the inbound sites use, so a
         * line can never appear twice in one chat (FriendList dedupes on it). */
        /* ★★ #572 ① — AN OUTGOING REQUEST MUST NOT RAISE THE USER'S OWN UNREAD COUNT.
         *
         * Damir's walk: he HIDES an outgoing request (#562) and a red dot still rides
         * the back arrow inside every other chat "until the peer accepts". The hide is
         * an FE tombstone in localStorage; the dot is not. It comes from
         * `FriendList.getUnreadMessageCount()`, which SingleChatPage pushes as
         * `setUnreadIndicator` (:2809). No FE skip can reach that number.
         *
         * ★ THE MECHANISM, read out of the source, not guessed:
         *   · `FriendMessage`'s constructor sets `read = false` for EVERY message,
         *     `local_sender` included (Ixian-Core `FriendMessage.cs`).
         *   · `Node.addMessageWithType` gates the unread increment on `read` ALONE
         *     (`Node.cs:925`) — it never looks at `localSender`.
         *   · So the `requestAddSent` marker the user's OWN "send request" writes
         *     counts as one unread message against the user.
         * That also explains why the home badge looked clean: home.html recomputes the
         * nav badge from its own rows and overwrites the push. The chat shell does not.
         *
         * This is the same defect `writeConnectedLine` fixes below, and the same fix:
         * snapshot the count and put it back. Clearing it to ZERO would silently mark a
         * genuinely unread message from that contact as read. */
        public static void writeRequestSentMarker(Address address)
        {
            try
            {
                Friend? friend = FriendList.getFriend(address);
                int unreadBefore = friend != null ? friend.metaData.unreadMessageCount : 0;
                Node.addMessageWithType(null, FriendMessageType.requestAddSent, address, 0, "", true);
                if (friend != null && friend.metaData.unreadMessageCount != unreadBefore)
                {
                    friend.metaData.unreadMessageCount = unreadBefore;
                    friend.saveMetaData();
                }
            }
            catch (Exception ex)
            {
                Logging.warn("Could not write the request-sent marker: " + ex.GetType().Name);
            }
        }

        /* ★ #572 ① — THE HEAL for requests that are ALREADY pending. Accounts made
         * before the fix above carry the stale +1, and the user cannot open the chat to
         * clear it when the row is hidden.
         *
         * The predicate is deliberately narrow, and each clause earns its place:
         *   · `state == FriendState.RequestSent` — the state the outgoing sites set.
         *     ⚠ NOT `!approved`: `approved` DEFAULTS TRUE and no outgoing site clears
         *     it, so an `approved` guard is dead for these exact rows (#395 F-1).
         *   · the LAST message is our own `requestAddSent` — this is what excludes the
         *     mutual-request case. If the peer also sent a request, THEIR requestAdd is
         *     the last message and it is genuinely unread, so the heal does not fire.
         *   · a peer who has not accepted cannot send messages, so with our marker
         *     newest there is nothing else the count can legitimately hold.
         * Idempotent, so it can run on every flush. Returns true when it changed data. */
        /* ⚠ review MINOR-4, on the two helpers' policies: writeRequestSentMarker PRESERVES
         * whatever count was there, because at write time we cannot know what it holds;
         * this one CLEARS it, because its predicate proves the marker is the only thing
         * that could have raised it. They are the same policy read at two moments, not
         * two policies. Today both reduce to zero anyway — FriendList.addFriend returns
         * null for an address already present, so every marker site fires only for a
         * brand-new Friend. */
        public static bool healOutgoingRequestUnread(Friend friend)
        {
            if (friend == null
                || friend.state != FriendState.RequestSent
                || friend.metaData.unreadMessageCount <= 0)
            {
                return false;
            }
            var lm = friend.metaData.lastMessage;
            if (lm == null
                || lm.type != FriendMessageType.requestAddSent
                || !lm.localSender)
            {
                return false;
            }
            friend.metaData.unreadMessageCount = 0;
            friend.saveMetaData();
            Logging.info("#572: cleared the unread count an outgoing contact request had raised against the user.");
            return true;
        }

        public static void writeConnectedLine(Friend friend)
        {
            try
            {
                /* ★ Audit MAJOR-3: this line is written because the USER just accepted —
                 * it is not an incoming message and must not behave like one. With the
                 * defaults, Node.addMessageWithType incremented unreadMessageCount (the
                 * chats-list badge and the nav badge with it) and fired a local "New
                 * Message" push notification for an event the user caused, on the one
                 * path where no chat page is open. No notification, no alert.
                 * ★ break-my-verdict MAJOR-3: local_sender stays FALSE. Setting it true
                 * silenced the notification but fell into the outgoing-status branch of
                 * the chats-row push, which stamps a permanent "sending" clock glyph on
                 * a message that is never transmitted — and adds the self-prefix to the
                 * excerpt. That is the same directional asymmetry #434 exists to remove,
                 * just pointing the other way. The inbound line has always been written
                 * with local_sender false; this matches it exactly.
                 * The unread count is snapshotted and restored because the increment is
                 * gated on `read`, not on `local_sender` — and clearing it to zero would
                 * silently mark a genuinely unread request message as read. */
                int unreadBefore = friend.metaData.unreadMessageCount;
                Node.addMessageWithType(new byte[] { 1 }, FriendMessageType.standard, friend.walletAddress, 0,
                    string.Format(SpixiLocalization._SL("global-friend-request-connected"), friend.nickname),
                    false, null, 0, false, false);
                if (friend.metaData.unreadMessageCount != unreadBefore)
                {
                    friend.metaData.unreadMessageCount = unreadBefore;
                    friend.saveMetaData();
                }
            }
            catch (Exception ex)
            {
                Logging.warn("Could not write the connected line: " + ex.GetType().Name);
            }
        }

        /* ★ Batch A (#539) — A6, THE DATA BUG: the redesigned chats-row menu ("Delete
         * chat" → "Delete contact too?") emitted NO verb — home.html tombstoned the row
         * and the contact + its history stayed on disk. These three handlers are the
         * per-address twins of ContactDetails' page-scoped ixian:remove /
         * ixian:removehistory. Every outcome is PUSHED (`removeContactResult`,
         * `removeHistoryResult`) so the shell can un-tombstone on a refusal — a row that
         * vanished while the data stayed is exactly the lie this batch removes.
         * The address is peer-supplied through the shell: parsed defensively, never
         * thrown inside onNavigating (the A-4 rule). */
        /* ★ CH3 (Session AD): the delete modal's "Delete media & files" box rides the SAME
         * verb as the deletion it belongs to, as a trailing `:media` token —
         *   ixian:removehistory:<addr>[:media] · ixian:removecontact:<addr>:<leave>[:media] ·
         *   ixian:leavegroup:<addr>[:media]
         * — so the two intents cannot race as two location.href sends (the L13 rule). The token
         * is stripped BEFORE the payload is parsed, the files are LISTED before the deletion
         * (read-only) and DELETED only after it reported success, so a refused deletion keeps
         * every file. Outgoing files are never touched (SContacts.collectReceivedMedia). */
        private const string MEDIA_FLAG = ":media";

        /// <summary>The purge runs OFF the UI thread (it walks every other contact's history
        /// before it deletes — loop r2: not onNavigating work); counts only reach the log.</summary>
        private static void schedulePurge(string verb, List<string> files, Address? owner)
        {
            int listed = files == null ? 0 : files.Count;
            if (listed == 0)
            {
                Logging.info(verb + ": media purge — nothing listed");
                return;
            }
            Task.Run(() =>
            {
                try
                {
                    int deleted = SContacts.purgeFiles(files, owner);
                    Logging.info(verb + ": media purge deleted " + deleted + " of " + listed + " files");
                    if (deleted > 0 && owner != null)
                    {
                        /* ★ #1202 (#1190 TODO, session 6b): an OPEN chat of the owner re-pushes the file rows it holds (their
                         * fLocal is read again — a purged file is now "0"). Main thread: getChatPage walks the navigation
                         * stack. Normally nothing is open (see SContacts.purgeFiles); never throws out of the Task. */
                        Address ownerAddress = owner;
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            try
                            {
                                Friend? of = FriendList.getFriend(ownerAddress);
                                if (of != null)
                                {
                                    Utils.getChatPage(of)?.refreshHeldFileRows();
                                }
                            }
                            catch (Exception rex)
                            {
                                Logging.warn(verb + ": chat rows " + rex.GetType().Name);   // the type only
                            }
                        });
                    }
                }
                catch (Exception ex)
                {
                    Logging.error(verb + ": media purge failed (" + ex.GetType().Name + ")");
                }
            });
        }

        private static bool takeMediaFlag(ref string payload)
        {
            string p = payload ?? "";
            if (p.EndsWith(MEDIA_FLAG, StringComparison.Ordinal))
            {
                payload = p.Substring(0, p.Length - MEDIA_FLAG.Length);
                return true;
            }
            payload = p;
            return false;
        }

        private void onRemoveHistoryFor(string address)
        {
            string status = "fail";
            string addr = "";
            string? deleted = null;   // ★ fixb3 item 2: the friend's own address text (the openContactDetails comparison)
            try
            {
                bool media = takeMediaFlag(ref address);
                addr = (address ?? "").Trim();
                Friend? f = FriendList.getFriend(new Address(addr));
                if (f != null)
                {
                    List<string> files = media ? SContacts.collectReceivedMedia(f) : new List<string>();
                    if (SContacts.removeHistory(f))
                    {
                        status = "ok";
                        deleted = f.walletAddress?.ToString();
                        if (media)
                        {
                            schedulePurge("removehistory", files, f.walletAddress);
                        }
                    }
                }
            }
            catch (Exception)
            {
                Logging.error("ixian:removehistory failed (malformed payload or address)");   // loop r1: no ex.Message (carries the token)
            }
            try { Utils.sendUiCommand(this, "removeHistoryResult", addr, status); } catch (Exception) { }
            /* ★ fixb3 item 2 (#1744 (3), P85): an OPEN chat-info page of that contact (Windows: the pane beside the chat, or
             * the detail slot — both are overlays) re-scans its shared items, so it stops showing the deleted media and
             * files. Only on "ok". Runs on the main thread: onNavigating (the ixian:removehistory: branch) is the WebView
             * Navigating handler (SpixiContentPage.cs, the spare-attach note); never throws (a type-only line). */
            if (status == "ok" && deleted != null)
            {
                try
                {
                    foreach (SpixiContentPage p in SpixiContentPage.getOverlayPages())
                    {
                        if (p is ContactDetails open && open.friendAddressString() == deleted)
                        {
                            open.refreshSharedItemsAfterDelete();
                        }
                    }
                }
                catch (Exception ex)
                {
                    Logging.warn("onRemoveHistoryFor: chat info " + ex.GetType().Name);   // the type only
                }
            }
            UIHelpers.shouldRefreshContacts = true;   // loop r2 R2-3: a REFUSAL must re-flush too (the shell un-tombstones)
            updateScreen();
        }

        // payload: `<address>:1|0` — 1 = the user chose, on the remove-contact sheet, to
        // LEAVE every shared group first (Core refuses to remove a group member).
        private void onRemoveContactFor(string payload)
        {
            string status = "fail";
            string addr = "";
            List<string> blockers = new List<string>();
            try
            {
                string p = (payload ?? "").Trim();
                bool media = takeMediaFlag(ref p);
                int sep = p.LastIndexOf(':');
                bool leave = false;
                if (sep > 0)
                {
                    leave = p.Substring(sep + 1).Trim() == "1";
                    addr = p.Substring(0, sep);
                }
                else
                {
                    addr = p;
                }
                Friend? f = FriendList.getFriend(new Address(addr));
                if (f != null)
                {
                    // loop r1 A-3: the removed contact's OPEN conversation must go — it is an
                    // OVERLAY (#225; `detailContent` is never assigned, HomePage:126-131), so
                    // the page's own overlay-aware popPageAsync closes it, exactly as the
                    // legacy remove sites do (ContactDetails:241 popToRoot · SingleChatPage:391).
                    // Resolved BEFORE the removal: getChatPage matches on the Friend reference.
                    var chat_page = Utils.getChatPage(f);
                    /* ★ F5-2 (#555, r2 per loop A-4/A-5/A-9) — BREADCRUMBS, the chats-row
                     * entry point. ONE flush (the writer thread drains continuously; four
                     * unbounded flush spins on the UI thread was ANR-shaped). ⚠ This body
                     * already sits inside a catch-all, so a MANAGED throw here is logged
                     * today — these lines earn their keep on a NATIVE crash or a later
                     * async turn (the checklist says so). "dispatched", not "done":
                     * popPageAsync is fire-and-forget (A-4). status is the fixed
                     * ok/left/blocked/fail vocabulary — no user data. */
                    IXICore.Meta.Logging.info("[CRASHDIAG] removecontact: start (leave=" + leave + ", media=" + media + ", openChat=" + (chat_page != null) + ")");
                    // CH3: listed BEFORE the removal (the history goes with the record), deleted only on success
                    List<string> files = media ? SContacts.collectReceivedMedia(f) : new List<string>();
                    status = SContacts.removeContact(f, leave, out blockers);
                    IXICore.Meta.Logging.info("[CRASHDIAG] removecontact: status=" + status + ", closing the open chat");
                    IXICore.Meta.Logging.flush();
                    if ((status == "ok" || status == "left") && chat_page != null)
                    {
                        try { chat_page.popPageAsync(); } catch (Exception) { }
                    }
                    if ((status == "ok" || status == "left") && media)
                    {
                        schedulePurge("removecontact", files, f.walletAddress);
                    }
                    IXICore.Meta.Logging.info("[CRASHDIAG] removecontact: teardown dispatched");
                }
            }
            catch (Exception)
            {
                // loop r1: NO ex.Message here — Core's Address ctor formats the base58 token
                // into its exception text, and this handler's token is peer-supplied
                Logging.error("ixian:removecontact failed (malformed payload or address)");
            }
            try
            {
                List<string> args = new List<string> { addr, status };
                args.AddRange(blockers);   // name/address pairs on "blocked" — each arg transport-escaped
                Utils.sendUiCommand(this, "removeContactResult", args.ToArray());
            }
            catch (Exception) { }
            UIHelpers.shouldRefreshContacts = true;   // loop r2 R2-3: every outcome re-flushes (a refused remove restores the row)
            updateScreen();
        }

        /* ★★ L13 (#676) — LEAVE A ROOM, address-scoped. The chats-row delete flow's
         * "Leave group" tick lands here INSTEAD of `ixian:removehistory:` (one verb, one
         * order — the same reason SContacts A4/A5 refused to fire two location.href sends
         * for one intent).
         *
         * ★ THE BODY IS SContacts.leaveGroup, NOT A THIRD COPY. sendLeave + immediate
         * removeFriend is #567's grammar and it already has one home; ContactDetails'
         * `ixian:leave` still inlines it, which is the second copy this project would be
         * paying for if this were a third.
         *
         * ★ WHY NO SEPARATE HISTORY VERB IS NEEDED, read at Ixian-Core 097341a:
         * FriendList.removeFriend deletes the history file AND the avatar
         * (localStorage.deleteMessages / deleteAvatar, FriendList.cs:436-440) before it
         * drops the record. Leaving therefore satisfies the "Delete chat" box on its own.
         *
         * ⚠ THE ORDER MATTERS AND IT IS THE OPPOSITE OF THE OBVIOUS ONE. The leave is
         * fanned out PER MEMBER (sendGroupSpixiMessage → sendSpixiMessage(pf, …) for each
         * member's own Friend), so the pending copies live on the MEMBER contacts, not on
         * the group record — removing the group immediately afterwards cannot strand them.
         * add_to_pending_messages and send_push_notification are both true on that path,
         * which is what lets the shell promise it reaches members who are offline.
         *
         * ⚠ The open conversation is resolved BEFORE the removal (getChatPage matches on
         * the Friend reference) and popped after — loop r1 A-3: a room you have left must
         * not leave a live chat page behind on a wide window. */
        private void onLeaveGroupFor(string address)
        {
            string status = "fail";
            string addr = "";
            try
            {
                bool media = takeMediaFlag(ref address);
                addr = (address ?? "").Trim();
                Friend? f = FriendList.getFriend(new Address(addr));
                if (f != null)
                {
                    var chat_page = Utils.getChatPage(f);
                    List<string> files = media ? SContacts.collectReceivedMedia(f) : new List<string>();   // CH3
                    if (SContacts.leaveGroup(f))
                    {
                        status = "left";
                        if (chat_page != null)
                        {
                            try { chat_page.popPageAsync(); } catch (Exception) { }
                        }
                        if (media)
                        {
                            schedulePurge("leavegroup", files, f.walletAddress);
                        }
                    }
                }
            }
            catch (Exception)
            {
                // no ex.Message — Core's Address ctor formats the peer-supplied base58 token
                // into its exception text (the same rule the four verbs above follow)
                Logging.error("ixian:leavegroup failed (malformed payload or address)");
            }
            try { Utils.sendUiCommand(this, "leaveGroupResult", addr, status); } catch (Exception) { }
            UIHelpers.shouldRefreshContacts = true;   // R2-3: a REFUSAL must re-flush too (the shell un-tombstones)
            updateScreen();
        }

        /* #967 (Damir, dial (a)): the B1 revoke verb `ixian:undorequest:<address>` and its
         * handler onUndoRequestFor are DELETED — no shell has sent it since #562 made the
         * outgoing "Request sent" row HIDE instead of remove (#947 removed the ContactDetails twin). */
        // A4/A5: read-only — the groups both of you are in, as name/address pairs.
        private void onSharedGroupsFor(string address)
        {
            string addr = "";
            List<string> pairs = new List<string>();
            try
            {
                addr = (address ?? "").Trim();
                Friend? f = FriendList.getFriend(new Address(addr));
                if (f != null)
                {
                    pairs = SContacts.sharedGroups(f);
                }
            }
            catch (Exception)
            {
                Logging.error("ixian:sharedGroups failed (malformed payload or address)");   // loop r1: no ex.Message (carries the token)
            }
            try
            {
                List<string> args = new List<string> { addr };
                args.AddRange(pairs);
                Utils.sendUiCommand(this, "setSharedGroups", args.ToArray());
            }
            catch (Exception) { }
        }

        private void onDeclineRequest(string address)
        {
            // CH2: decline = remove the friend (mirrors SingleChatPage's undorequest).
            // ★ HANDOVER SWEEP A-5: fenced, like its accept twin. This handler REMOVES a
            // friend, so a throw here would leave the verb half-applied and would unwind
            // into the platform navigation catch.
            string addr = (address ?? "").Trim();
            string status = "fail";
            try
            {
                Friend friend = FriendList.getFriend(new Address(addr));
                if (friend != null)
                {
                    /* ★ #978 (#970): a decline REMEMBERS the requester, so its re-sent request is
                     * dropped (SRequestIgnore). ★ #984 (r2 review MINOR-1): the card is incoming by
                     * who SENDS the verb, not by the contact's STATE — a stale card (accepted inside
                     * the chat before the list refreshed) or a crafted verb could name an Approved
                     * contact. The state test is the same one the in-chat pane uses. ★ r2 MINOR-6:
                     * remembered BEFORE the removal, so a re-sent request landing between the two
                     * finds the address already listed; a REFUSED removal takes it back off. */
                    bool declinedIncoming = friend.type == FriendType.Normal && !friend.bot
                        && friend.state != FriendState.RequestSent && friend.state != FriendState.Approved;
                    /* ★ S16 (#1320 F5): the decline REMOVES exactly what the request CARD shows — the card's own predicate
                     * (loadChats / updateChat: `!friend.approved && lastMessage is their requestAdd`). ★ #46 r1 (R1-n5): no
                     * stricter, so a bot or payment-type card's Decline works; the ignore list keeps its own test above. An
                     * approved contact or my own request is refused: nothing removed, the list re-flushes (a stale card goes),
                     * the status stays "fail". The warn names no verb (the gate-5 walk reads an "ixian:" literal as a head). */
                    var declineLast = friend.metaData.lastMessage;
                    if (!S16SecRules.declineAllowed(friend.approved,
                        declineLast != null && declineLast.type == FriendMessageType.requestAdd,
                        declineLast != null && declineLast.localSender))
                    {
                        Logging.warn("declineRequest refused: not an incoming request");
                        UIHelpers.shouldRefreshContacts = true;
                    }
                    else
                    {
                        string declinedAddr = friend.walletAddress.ToString();
                        CoreMessageWriter.arrivals.forgetAddress(declinedAddr);   // ★ P0 #1155: a declined request gets nothing put back
                        bool listed = declinedIncoming && SRequestIgnore.add(declinedAddr);
                        bool removed = false;
                        try
                        {
                            removed = FriendList.removeFriend(friend);
                        }
                        finally
                        {
                            // ★ #985 (r3 MINOR-2): a refused OR a throwing removal takes it back off
                            if (!removed && listed) SRequestIgnore.remove(declinedAddr);
                            // R2-3: a REFUSED removal re-flushes too, so the request card comes back —
                            // ★ #986 (r4 NIT-6): and a THROWING one (it used to skip this line)
                            UIHelpers.shouldRefreshContacts = true;
                        }
                        if (removed)
                        {
                            status = "ok";
                            SChatPrefs.forgetAgent(friend.walletAddress.ToString()); SChatPrefs.setFavorite(friend.walletAddress.ToString(), false);   // CH4: the preference leaves with the record
                            SSightingStore.forget(friend.walletAddress.ToString());   // ★ G-2: the kept sighting leaves with the contact
                            SReactionFlags.clear(friend.walletAddress.ToString());    // ★ #1148 (4): the reaction heart too
                            SAppDeclines.clear(friend.walletAddress.ToString());    // ★ S8 #46 r4 (MINOR-3): the declined invite rows leave with it too
                            SPeerLocalStores.forget(friend.walletAddress.ToString());   // ★ S9: the joined rows, played clips and photo groups leave with it too
                            if (SmallFixFlags.DeclineClears) SContacts.scheduleSentSweep();   // my Sent copies this chat named go too, as in SContacts.removeContact
                            if (SmallFixFlags.DeclineClears) ChatMediaStore.deleteChat(friend.walletAddress);   // the kept thumbnails and peaks of the declined chat go too (never throws)
                            SNotificationPrefs.forgetContact(friend.walletAddress.ToString());   // ★ S15 (O-06, #1293): the per-contact mute key leaves with the record
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.error("ixian:declineRequest failed (malformed payload or address): " + ex.GetType().Name);
            }
            /* ★ #46 loop B, MAJOR-1 — THE RECORD IS GONE, SO SAY SO.
             * Declining removed the friend and pushed nothing, so the shell kept every
             * localStorage key that carries this address. `undoRequestResult` is the command
             * name this class already uses for the same outcome on the same record
             * (the B1 revoke, deleted by #967) — a second call site, not a new push. The address is echoed
             * exactly as the shell sent it, so the shell can match its own emit.
             * ⚠ The status reports the LOCAL removal only. "fail" sweeps nothing. */
            try { Utils.sendUiCommand(this, "undoRequestResult", addr, status); } catch (Exception) { }
        }

        private void onUninstallApp(string appId)
        {
            // A1: same removal AppDetailsPage.onUninstall uses (MiniAppManager.remove).
            // Re-render the tab UNCONDITIONALLY (mirrors AppDetailsPage setting
            // shouldRefreshApps regardless) so the FE's optimistic tile-removal and the
            // authoritative C# list always converge — even if remove() returns false
            // (app already gone), loadApps re-pushes the current truth.
            Node.MiniAppManager.remove(appId);
            UIHelpers.shouldRefreshApps = true;
            loadApps(true);
        }

        public SpixiContentPage? getDetailContent()
        {
            return detailContent;
        }
    }
}
