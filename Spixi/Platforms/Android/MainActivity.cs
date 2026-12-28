using Android;
using Android.App;
using Android.Content;
using Android.Content.PM;
using Android.OS;
using Android.Views;
using AndroidX.Core.Content;
using AndroidX.Core.View;
using IXICore.Meta;
using Microsoft.Maui;
using Microsoft.Maui.ApplicationModel;
using Plugin.Fingerprint;
using SPIXI;
using SPIXI.Interfaces;
using SPIXI.Lang;
using System;
using System.IO;
using System.Threading.Tasks;
using View = Android.Views.View;

namespace Spixi;

/* ★★ L17 (2026-08-31): THE LAUNCHER ICON CAME FROM HERE, NOT FROM MauiIcon.
 *
 * This attribute pointed at "@mipmap/ic_launcher" — a COMMITTED adaptive icon set
 * (Platforms/Android/Resources/mipmap-anydpi-v26/ic_launcher.xml → drawable/
 * ic_launcher_background.xml, a 192dp vector filled #FF154576, plus ic_launcher_foreground)
 * that predates the redesign. Meanwhile Spixi.csproj's MauiIcon generates @mipmap/appicon
 * on every build, and NOTHING referenced it. So editing appicon.svg changed the iOS,
 * Windows and Mac icons and could not touch Android at all.
 *
 * ⚠ It cost Damir two clean rebuilds before anyone read this line. He cleared the
 * resizetizer cache and uninstalled, on my instructions, and correctly reported the
 * launcher "still old" — it was not stale, it was a different icon.
 *
 * ★ Pointed at the generated pair now, so the csproj is the ONE source for every platform.
 *
 * ★★ SESSION D (#679): DAMIR CONFIRMED THE NEW ICON ON A DEVICE, AND THE OLD SET IS NOW
 * DELETED — sixteen files, the whole committed adaptive set this attribute used to name:
 * the two anydpi-v26 adaptive XMLs, the round/square PNG pair across six densities, and
 * the two drawable vectors they composed. This file was their only consumer.
 * ⚠ THE REASON TO DELETE RATHER THAN LEAVE THEM: a committed launcher set sitting beside a
 * generated @mipmap/appicon is two icons where the build only ever shows you one, and the
 * cost of that ambiguity has already been paid — twice, in clean rebuilds, by the person
 * who could see the wrong icon and could not see why. A smoke pin holds both halves now:
 * this attribute points at the generated pair, and the old set is gone from the tree. */
[Activity(Label = "Spixi",
    Icon = "@mipmap/appicon",
    RoundIcon = "@mipmap/appicon_round",
    Theme = "@style/MainTheme",
    MainLauncher = true,
    SupportsPictureInPicture = true,
    ResizeableActivity = true,
    LaunchMode = LaunchMode.SingleInstance,
    ConfigurationChanges = ConfigChanges.ScreenSize |
                        ConfigChanges.Orientation |
                        ConfigChanges.UiMode |
                        ConfigChanges.ScreenLayout |
                        ConfigChanges.SmallestScreenSize |
                        ConfigChanges.Density,
    WindowSoftInputMode = SoftInput.AdjustResize)]
public class MainActivity : MauiAppCompatActivity
{
    public const int PickImageId = 1000;
    public const int SaveFileId = 1001;
    public const int PickImagesId = 1002;   // ★ S9 (#1244): the chat's multi-photo pick (SFilePicker.PickImagesAsync)
    /** The file that the open "Save as" picker is for, and who hears the end. Static: the answer can reach an activity that the system made again. */
    public static (string path, TaskCompletionSource<string>? end) SaveFile { get; set; }

    public TaskCompletionSource<SpixiImageData?> PickImageTaskCompletionSource { set; get; }
    /* ★ S9 #46 r1 m-9: STATIC — the result reaches whichever MainActivity instance the system delivers it to (a recreated
     * activity included), so the chat's pick (and its mediaBusy) can never wait on a dead instance's field. */
    public static TaskCompletionSource<System.Collections.Generic.List<SpixiImageData>>? PickImagesTaskCompletionSource { set; get; }
    public static int PickImagesMax { set; get; } = 10;
    internal static MainActivity Instance { get; private set; }
    public static Thickness? Insets = null;

    /* ★ AND-7 (#396/#401) FULL BLEED. The top system-bar inset, in CSS pixels
     * (device-independent), for the WebView shells to pad THEMSELVES with.
     *
     * Why this exists: the window already draws edge-to-edge
     * (SetDecorFitsSystemWindows(false), below) and both bars are transparent, but the
     * InsetsListener then padded the ROOT CONTENT VIEW down by the status-bar height —
     * so every page, WebView included, started BELOW the status bar and the visible
     * strip was the root background. #391 made that strip MATCH each screen; Damir's
     * ask is for it not to EXIST ("full bleed to the top", named for the wallet hero
     * and the launch gradient). So the top padding is gone and the inset travels into
     * the shells instead, where the iOS-#282 chrome already knows what to do with it.
     * Android's env(safe-area-inset-top) cannot carry it — it reports the display
     * CUTOUT only, which is why the #282 chrome reads 0 here.
     *
     * Physical px ÷ density: Android insets are physical pixels, CSS px are DIPs. (The
     * old Android-15 modal branch in SpixiContentPage divided by a hardcoded 3 for the
     * same reason — that hack goes with this change.) */
    public static double TopInsetDip = 0;

    /* ★ AND-45 (Session Y, Damir 2026-09-18 — "the transparent notch below the composer";
     * #872 ① recipe, #875 reopened by his word). THE BOTTOM HALF OF THE SAME MOVE. The
     * InsetsListener padded the root content view by max(ime, navBar), which painted a
     * root-coloured band under every shell where the gesture pill sits. Now the root pads
     * the IME LEG ONLY (the AND-16/#334 keyboard mechanism — adjustResize shrinking the
     * content view through this padding — is untouched), and the NAVIGATION-BAR inset
     * travels into the shells as *SL{AndroidInsetBottom} + a `setInsetBottom` push, where
     * base.css folds it into `--safe-bottom` beside env(safe-area-inset-bottom) (which
     * Android reports as 0). The composer, the bottom nav, every sheet and toast then pad
     * THEMSELVES and paint their own surface under the transparent bar — the iOS-#282 rule,
     * on Android, at the bottom.
     * ⚠ The published value is the NAV-BAR inset and NOTHING ELSE — constant across a
     * keyboard round. The root view pads the part of the keyboard that rises ABOVE the
     * bar (ime − navBar), the shells pad the bar; the two legs add up to the IME height
     * with the keyboard up and to the bar with it down, so no push is needed when the
     * IME moves (the #46 loop on this batch: an effective "0 while the keyboard is up"
     * value had to be PUSHED through the bridge one to three frames after the root
     * re-laid out — a visible one-bar jump of the composer on every open and close — and
     * a mini-app page captured the 0 at its chrome pass and kept it). It changes only
     * when the system bar itself does (gesture ⇄ 3-button, rotation), and then it is
     * pushed to every live shell. */
    public static double BottomInsetDip = 0;
    private static string lastBottomPublished = "";

    internal static void publishBottomInset(double dip, bool pushLive)
    {
        if (dip < 0 || double.IsNaN(dip) || double.IsInfinity(dip))
        {
            return;
        }
        BottomInsetDip = dip;
        string v = dip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);
        SpixiLocalization.addCustomString("AndroidInsetBottom", v);
        if (pushLive && v != lastBottomPublished)
        {
            lastBottomPublished = v;
            UIHelpers.pushBottomInsetToAllPages(v);
        }
        else if (!pushLive)
        {
            lastBottomPublished = v;
        }
    }

    /* ★ #922 (Session AC, the landscape rail): the SIDE insets, published like the bottom one —
     * carriers (*SL{AndroidInsetLeft}/{AndroidInsetRight}) for the first frame + a `setInsetSides`
     * push to every live shell when they change. They change on ROTATION (the 3-button bar moves to
     * a side edge; a display cutout lands left or right depending on the rotation direction) and
     * they are keyboard-independent by construction (system bars only, never the IME). The root is
     * NOT padded by them (the app draws edge-to-edge) — the shells consume them: the landscape rail
     * pads its inline-start by --safe-left, the views their inline-end by --safe-right. */
    public static double LeftInsetDip = 0, RightInsetDip = 0;
    private static string lastSidesPublished = "";

    internal static void publishSideInsets(double leftDip, double rightDip, bool pushLive)
    {
        if (leftDip < 0 || rightDip < 0 || double.IsNaN(leftDip) || double.IsNaN(rightDip) || double.IsInfinity(leftDip) || double.IsInfinity(rightDip))
        {
            return;
        }
        LeftInsetDip = leftDip;
        RightInsetDip = rightDip;
        string l = leftDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);
        string r = rightDip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);
        SpixiLocalization.addCustomString("AndroidInsetLeft", l);
        SpixiLocalization.addCustomString("AndroidInsetRight", r);
        string key = l + "|" + r;
        if (pushLive && key != lastSidesPublished)
        {
            lastSidesPublished = key;
            UIHelpers.pushSideInsetsToAllPages(l, r);
        }
        else if (!pushLive)
        {
            lastSidesPublished = key;
        }
    }

    // Publish the inset as a generatePage carrier (*SL{AndroidInsetTop}). Same grammar
    // as *SL{SpixiThemeName} and *SL{LaunchBootView}: it lands in the FIRST FRAME of
    // every document, so no shell ever paints one frame under the status bar.
    /* ★ #924 (walk AC.7/AC.8, Damir 2026-09-23): the TOP inset is now pushed LIVE, exactly
     * like the bottom (AND-45) and the sides (#922). AND-7 baked it as a carrier only and
     * logged the residual — "a rotation while a page is on screen is not covered" — which
     * was acceptable while nobody rotated. #918/#922 made rotation a feature, and on a
     * phone with a display cutout the status bar is ~48 dp in PORTRAIT (it clears the
     * punch-hole) and ~24 dp in LANDSCAPE: the wallet tools row and the apps topbar kept
     * padding by the portrait value after the turn (his screenshot: a 60 dp band where
     * 12 + 24 was expected). The listener already fires on every inset change, so the
     * push rides it with the same "changed value only" latch as the other two. The
     * per-page re-push in SpixiContentPage.applyPlatformPageChrome stays: it heals a
     * document that was not live at the time of the change. */
    private static string lastTopPublished = "";

    internal static void publishTopInset(double dip, bool pushLive)
    {
        if (dip < 0 || double.IsNaN(dip) || double.IsInfinity(dip))
        {
            return;
        }
        TopInsetDip = dip;
        string v = dip.ToString("0.##", System.Globalization.CultureInfo.InvariantCulture);
        SpixiLocalization.addCustomString("AndroidInsetTop", v);
        if (pushLive && v != lastTopPublished)
        {
            lastTopPublished = v;
            UIHelpers.pushTopInsetToAllPages(v);
        }
        else if (!pushLive)
        {
            lastTopPublished = v;
        }
    }
    /* ★ S9 A-FLASH C1 (#1205, Damir's clip: cold start = the blue splash, then the home shell's WHITE boot cover, then
     * home). The cover (home.html `.app-boot`) was on glass the moment the splash exited.
     * ★ #46 r1 (MINOR-4): r0 skipped the content view's DRAW (a pre-draw listener answering false) — that can stop
     * Chromium's frames too, so rAF / transitionend might never run and every hold would end at the cap. Now the content
     * keeps drawing UNDERNEATH a NATIVE overlay added on top of the decor view at create: the activity's own window
     * splash drawable (`@layout/splash_screen`: #175595 + the splash bitmap — exactly what shows between the system
     * splash and the first content frame), falling back to the plain #175595. It is removed (instantly) when home.html
     * has REMOVED its cover and sends `ixian:bootDropped` (HomePage → releaseBootHold("dropped")), or at BootHoldCapMs
     * ("cap"). ONCE per process, and only when App chose HomePage as the boot root (no lock, no first run, no retry —
     * their shells send nothing); a re-created activity is never covered. On the decor view, so MAUI's SetContentView
     * cannot drop it. Android only. Main thread. */
    private const int BootHoldCapMs = 1500;
    private static bool bootHoldUsed = false;
    private static BootCover? bootHold = null;

    private void startBootHold(View? rootView)
    {
        try
        {
            if (bootHoldUsed || rootView == null || !global::Spixi.App.homeIsBootRoot)
            {
                return;
            }
            bootHoldUsed = true;
            if (Window?.DecorView is not ViewGroup decor)
            {
                return;
            }
            View cover = new View(this);
            if (OperatingSystem.IsAndroidVersionAtLeast(31))
            {
                /* ★ #46 r2 (M1): on Android 12+ the launch screen is the SYSTEM splash — windowSplashScreenBackground +
                 * windowSplashScreenAnimatedIcon (values-v31 / values-night-v31), NOT the layer-list below (a stale drawable
                 * there, SPlatformUtils). Its icon geometry (the system's icon view size and adaptive mask) is not something
                 * this code can reproduce exactly, and a mark at another size would be a new jump — so the cover is the
                 * SAME background colour only, read from the theme (light #175595 / night #13171b). */
                cover.SetBackgroundColor(splashBackgroundColor());
            }
            else
            {
                Android.Graphics.Drawables.Drawable? ground = null;
                try { ground = ContextCompat.GetDrawable(this, Resource.Layout.splash_screen); } catch (Exception) { }
                if (ground != null)
                {
                    cover.Background = ground;   // below 31 the window splash IS this layer-list
                }
                else
                {
                    cover.SetBackgroundColor(Android.Graphics.Color.ParseColor("#175595"));
                }
            }
            cover.Clickable = true;   // nothing behind it takes a tap while it is up
            cover.Elevation = 10000f;
            decor.AddView(cover, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MatchParent, ViewGroup.LayoutParams.MatchParent));
            cover.BringToFront();
            bootHold = new BootCover(decor, cover);
            new Handler(Looper.MainLooper!).PostDelayed(() => releaseBootHold("cap"), BootHoldCapMs);
        }
        catch (Exception e)
        {
            Logging.warn("boot hold failed to start (" + e.GetType().Name + ")");
            releaseBootHold("cap");
        }
    }

    /** ★ #46 r2 (M1): the theme's windowSplashScreenBackground (API 31+; follows the night qualifier), else #175595. */
    private Android.Graphics.Color splashBackgroundColor()
    {
        try
        {
            Android.Util.TypedValue tv = new Android.Util.TypedValue();
            if (OperatingSystem.IsAndroidVersionAtLeast(31) && Theme != null
                && Theme.ResolveAttribute(Android.Resource.Attribute.WindowSplashScreenBackground, tv, true)
                && tv.Type >= Android.Util.DataType.FirstColorInt && tv.Type <= Android.Util.DataType.LastColorInt)
            {
                return new Android.Graphics.Color(tv.Data);
            }
        }
        catch (Exception)
        {
        }
        return Android.Graphics.Color.ParseColor("#175595");
    }

    /** ★ S9 A-FLASH C1: remove the cover — `why` = "dropped" (home removed its own cover) or "cap". Idempotent; main thread. */
    internal static void releaseBootHold(string why)
    {
        BootCover? hold = bootHold;
        bootHold = null;
        if (hold == null)
        {
            return;
        }
        hold.release(why == "dropped" ? "dropped" : "cap");
    }

    private sealed class BootCover
    {
        private readonly ViewGroup parent;
        private readonly View cover;
        private readonly long t0 = System.Environment.TickCount64;
        private bool released = false;

        public BootCover(ViewGroup p, View c)
        {
            parent = p;
            cover = c;
        }

        public void release(string why)
        {
            if (released)
            {
                return;
            }
            released = true;
            try
            {
                parent.RemoveView(cover);
            }
            catch (Exception)
            {
                try { cover.Visibility = ViewStates.Gone; } catch (Exception) { }
            }
            if (SPIXI.P1Perf.enabled)
            {
                SPIXI.P1Perf.line("boot hold ms=" + (System.Environment.TickCount64 - t0) + " why=" + why);   // dev-only, fixed words + an integer
            }
        }
    }

    /* ★ S14 (#1280): ONE back path on every Android version.
     * Android 16 + targetSdk 36 = predictive back: the system asks the OnBackPressedDispatcher, never Activity.OnBackPressed.
     * MAUI 10.0.71 MauiAppCompatActivity enables its own callback only while Window.CanConsumeBackNavigation (a modal or a
     * nav stack > 1). Our overlays live on HomePage, so that callback was disabled, the system default ran and the task went
     * home (log android-s14-backswipe.txt: TYPE_RETURN_TO_HOME, no app code ran).
     * Fix: this callback is ALWAYS enabled and runs MAUI's own pipeline (the AndroidLifecycle.OnBackPressed delegates =
     * Window.BackButtonClicked → page.OnBackButtonPressed, what MauiAppCompatActivity.HandleBackNavigation runs). Not handled →
     * MoveTaskToBack (13c #1277), never Finish. LifecycleEventServiceExtensions.InvokeLifecycleEvents is internal, so the public
     * ILifecycleEventService.InvokeEvents with the same key (typeof(TDelegate).Name = "OnBackPressed") is used.
     * ⚠ The price: an always-enabled callback means no system back-to-home preview animation on the chats list. */
    private sealed class SpixiBackCallback : AndroidX.Activity.OnBackPressedCallback
    {
        private readonly MainActivity activity;
        private bool running = false;   // re-entrancy guard: a handler that re-dispatches back must not recurse

        public SpixiBackCallback(MainActivity a) : base(true)
        {
            activity = a;
        }

        public override void HandleOnBackPressed()
        {
            if (running)
            {
                return;
            }
            running = true;
            try
            {
                bool handled = false;
                var life = IPlatformApplication.Current?.Services?.GetService(typeof(Microsoft.Maui.LifecycleEvents.ILifecycleEventService))
                    as Microsoft.Maui.LifecycleEvents.ILifecycleEventService;
                if (life != null)
                {
                    Microsoft.Maui.LifecycleEvents.LifecycleEventServiceExtensions.InvokeEvents<Microsoft.Maui.LifecycleEvents.AndroidLifecycle.OnBackPressed>(
                        life, nameof(Microsoft.Maui.LifecycleEvents.AndroidLifecycle.OnBackPressed), del => handled = del(activity) || handled);
                }
                string route = "handled";
                if (!handled)
                {
                    route = "background";
                    if (!activity.MoveTaskToBack(true))
                    {
                        /* #46 fix r1 (R1 NIT-5): the task did not move (refused) → the framework default, so back is never a no-op
                         * on the Launch root: this callback steps aside for ONE dispatch (the dispatcher then runs the
                         * ComponentActivity fallback = Activity.onBackPressed; MAUI's callback is disabled here — nothing consumed
                         * the back), and is enabled again before this returns. The only Enabled write in this file. */
                        route = "default";
                        Enabled = false;
                        try
                        {
                            activity.OnBackPressedDispatcher.OnBackPressed();
                        }
                        finally
                        {
                            Enabled = true;
                        }
                    }
                }
                if (SPIXI.P1Perf.enabled)
                {
                    SPIXI.P1Perf.line("back route=" + route);   // dev-only, fixed words: handled | background | default
                }
            }
            catch (Exception e)
            {
                Logging.warn("back route failed: " + e.GetType().Name);
            }
            finally
            {
                running = false;
            }
        }
    }

    /* ★ S14 (#1280): the legacy key path (Android ≤ 15, no predictive back) lands here. MAUI's override would run
     * HandleBackNavigation and then base → the dispatcher → our callback = the handlers twice. Route it to the dispatcher
     * only, so every back goes through SpixiBackCallback exactly once. */
    [Obsolete]
#pragma warning disable 809
    public override void OnBackPressed()
#pragma warning restore 809
    {
        OnBackPressedDispatcher.OnBackPressed();
    }

    /* ★ perfb1 P-12 (WarmOnIdle): the TIME of the last touch (System.Environment.TickCount64, ms) for the hidden-WebView warm
     * gate (SpixiContentPage.inputIdleWaitMs → WarmIdleRules). ONE long and nothing else: no position, no log, no
     * allocation. Written and read on the UI thread; every touch of the window passes here before a view sees it.
     * #46 r1 S-10: `internal` with a `private set` — only this class writes it; the gate reads it (same assembly). */
    internal static long lastTouchMs { get; private set; }

    public override bool DispatchTouchEvent(MotionEvent? e)
    {
        lastTouchMs = System.Environment.TickCount64;   // System.: Android.OS has an Environment type too (CS0104)
        return base.DispatchTouchEvent(e);
    }

    protected override void OnCreate(Bundle? bundle)
    {
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActIn);   // ★ coldstart1 (#1680)
        /* The theme "System" follows a change that came while there was no activity (#3181). MAUI reads the theme of the phone when it makes the Application,
         * then only in OnConfigurationChanged of an activity: a process that a push started at night was still dark in the morning. Here MAUI reads it again;
         * a change raises its own event, and the handler in App.xaml.cs does what it always does: it pushes the theme. The pages that exist hold documents of
         * the old theme, and the views of this activity load them after this point: so the documents are made again here. The same after a theme that was
         * pushed while the activity before this one was in front. No push since the documents were made: nothing is made again.
         * It stands before `Instance`: the handler also paints the system bars of Instance, and this activity has no window content yet. With no activity
         * before this one that step paints nothing; setEdgeToEdge below paints the bars. */
        IPlatformApplication.Current?.Application?.ThemeChanged();
        if (UIHelpers.documentsHaveOldTheme)
        {
            UIHelpers.reloadAllPages();
        }
        Instance = this;

        base.OnCreate(bundle);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActBase);   // ★ coldstart1 (#1680)

        // ★ S14 (#1280): our back callback, added AFTER MAUI's (base.OnCreate) so the dispatcher asks it first. See SpixiBackCallback.
        // No managed field: the dispatcher holds the Java callback, and the Android GC bridge keeps its managed peer alive with it.
        OnBackPressedDispatcher.AddCallback(this, new SpixiBackCallback(this));

        // ★ Session Safety (S-4, P34; #46 r1): prune the Share staging folder (<cache>/share/: entries older than an hour) —
        // once per process, never throws.
        SFileOperations.sweepShareFolder(this);

#if DEBUG
        // #334: make the app's WebViews visible to chrome://inspect (Debug builds
        // only) — the AND-16/20 keyboard measurement + AND-18/19 inspection need
        // console access; nothing in the tree enabled this before.
        Android.Webkit.WebView.SetWebContentsDebuggingEnabled(true);
#endif

        CrossFingerprint.SetCurrentActivityResolver(() => this);

        SpixiLocalization.addCustomString("Platform", "Xamarin-Droid");

        // Opt into edge-to-edge drawing
        WindowCompat.SetDecorFitsSystemWindows(Window, false);

        Window?.SetStatusBarColor(Android.Graphics.Color.Transparent);
        Window?.SetNavigationBarColor(Android.Graphics.Color.Transparent);
        /* ★ AND-45 (Session Y, the #46 loop): a TRANSPARENT nav-bar colour is not a transparent
         * bar on API 29+ — the OS enforces contrast by default and paints its own translucent
         * scrim under a fully transparent bar in 3-button mode, so the shell's surface under it
         * would still be banded. The shells now paint their own surface there (`--safe-bottom`),
         * and SPlatformUtils.setEdgeToEdge picks the glyph tone from that surface, so the OS
         * scrim is switched off. */
        if (OperatingSystem.IsAndroidVersionAtLeast(29) && Window != null)
        {
            Window.NavigationBarContrastEnforced = false;
        }

        // AND-6 (#334): bar icon appearance (light/dark) now lives in
        // SPlatformUtils.setEdgeToEdge() below, theme-driven — the hardcoded
        // white icons here were unreadable over the light surface.

        var rootView = FindViewById(Android.Resource.Id.Content);

        if (rootView != null)
        {
            ViewCompat.SetOnApplyWindowInsetsListener(rootView, new InsetsListener());
            SPlatformUtils.setEdgeToEdge();
        }
        // End of edge-to-edge setup

        SPIXI.P1Perf.coldDraw(this);   // ★ coldstart1 (#1680)
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActHold);   // ★ coldstart1 (#1680)
        startBootHold(rootView);   // ★ S9 A-FLASH C1 (#1205)

        if (ContextCompat.CheckSelfPermission(Instance, Manifest.Permission.Camera) != Permission.Granted)
        {           
            Permissions.RequestAsync<Permissions.Camera>();
            //Permissions.RequestAsync<Permissions.Microphone>();
            //Permissions.RequestAsync<Permissions.Media>();
        }
        Permissions.RequestAsync<Permissions.StorageWrite>();

        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActOut);   // ★ coldstart1 (#1680)
        handleNotificationIntent(Intent);
#if SPIXI_DEV_COEXIST
        if (bundle == null)   // ★ perfb1toggle (#1595): a fresh creation only — a re-created activity gets the same launch intent again
        {
            readPerfB1Extra(Intent);   // store only, acts at the next start
        }
#endif
    }

    /* ★ #454 — the pause hook for the app lock. See App.lockOnPause for the whole
     * reasoning; in one line: the lock has to be the last frame the app DRAWS, because
     * the frame Android restores on the way back is on screen before any managed code
     * runs, and no resume-time cover can get in front of it.
     *
     * OnPause, not OnStop. MAUI's Application.OnSleep is raised from OnStop, by which
     * point the window is already going away — that is exactly why #442's cover was
     * added to the view tree and never painted. OnPause still has a live, drawing
     * window.
     *
     * Before base.OnPause() so the swap is queued as early as the platform allows.
     * Guarded and self-contained: with the app lock disabled it does nothing at all. */
    /* ★ #461 (Damir on device): the residual flash IS the task snapshot.
     *
     * #454 made the LIVE view tree show the lock at pause, and that helped — "faster and
     * smoother" — but the chat list still appeared for a moment on the way back. The
     * discriminator was one look at the task switcher: its thumbnail showed the CHAT
     * LIST. That thumbnail and the flash are the SAME PICTURE. Android captures the
     * window when the task goes to the background and draws that capture during the
     * app-open animation, before the app draws anything at all. No managed code runs
     * early enough to get in front of it — the same wall #442 hit from the other side.
     *
     * ⚠ The question was framed badly when it was asked: "blank the recents thumbnail"
     * was offered as a SEPARATE cosmetic item to the resume flash, and Damir reasonably
     * declined it to keep screenshots. They are ONE item. Declining the thumbnail keeps
     * the flash.
     *
     * `setRecentsScreenshotEnabled(false)` is API 33+ and stops the system taking that
     * capture at all — WITHOUT blocking screenshots, which is what FLAG_SECURE would
     * have cost. Damir's phone is Android 14. Below 33 nothing is applied: FLAG_SECURE is
     * the only lever there, and it is not a trade he chose.
     *
     * Only while the app lock is ON, and applied symmetrically so turning the lock off
     * gives the thumbnail back. Called from OnResume and on the way into OnPause, so it
     * stays in step with the preference — including when the user enables the lock in
     * Settings and backgrounds the app with no resume in between. */
    private void applyRecentsPrivacy()
    {
        if (!OperatingSystem.IsAndroidVersionAtLeast(33))
        {
            return;
        }
        try
        {
            bool locked = (Microsoft.Maui.Controls.Application.Current as App)?.isLockEnabled() == true;
            SetRecentsScreenshotEnabled(!locked);
        }
        catch (Exception e)
        {
            Logging.error("applyRecentsPrivacy failed: " + e);
        }
    }

    protected override void OnResume()
    {
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ResumeIn);   // ★ coldstart1 (#1680)
        base.OnResume();
        applyRecentsPrivacy();   // #461: keep it in step with the lock preference
        /* ★ S16 (#1311 (a)): the [THEME] resume line — a flip while backgrounded shows here as req ≠ baked or cfg ≠ req, with
         * or without a later `[THEME] event`. Enum names + fixed words only. */
        try
        {
            Logging.info("[THEME] resume req=" + Microsoft.Maui.Controls.Application.Current?.RequestedTheme
                + " baked=" + S16FixRules.themeWord(SpixiLocalization.getLocalizedString("SpixiThemeName"))
                + " " + S16FixRules.androidCfgWords(this));
        }
        catch (Exception)
        {
        }
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ResumeOut);   // ★ coldstart1 (#1680)
    }

    /* ★ F3 — the lock's deferred auth is released HERE, from OnPostResume, and through a
     * REAL post.
     *
     * ⚠ THE FIRST CUT OF THIS FIX DID NOT WORK, and the audit caught it before the device
     * did — which would have been the FOURTH no-op fix on this surface. It used
     * `MainThread.BeginInvokeOnMainThread` from `OnResume`, and that method SHORT-CIRCUITS
     * when it is already on the main thread:
     *     if (IsMainThread) { action(); } else { PlatformBeginInvokeOnMainThread(action); }
     * `OnResume` is always on the main thread, so the "post" executed inline, still inside
     * handleResumeActivity — the prompt fired microseconds later than before and nothing
     * observable changed. A posting helper that silently does not post is exactly the
     * lifecycle-edge trap that cost #442 and #460.
     *
     * TWO real guarantees now, and they are independent:
     *   ① `OnPostResume` is the canonical "resume has completed" edge, and it is where
     *      androidx dispatches the Lifecycle to RESUMED (ReportFragment.onActivityPostResumed).
     *      That matters specifically here: androidx.biometric commits a fragment, and the
     *      device-credential path (Damir's PATTERN) launches ConfirmDeviceCredential — a
     *      separate ACTIVITY — which is dropped or deferred from a host that is not resumed.
     *   ② `View.Post` on the decor view ALWAYS enqueues to the view's handler; unlike
     *      MainThread it has no already-on-thread shortcut, so the work genuinely runs on a
     *      later message.
     *
     * `lifecycle=` is logged with it so the next device round PROVES the mechanism instead
     * of inferring it: it must now read RESUMED. If it reads STARTED, this is wrong again
     * and the log says so immediately. */
    protected override void OnPostResume()
    {
        base.OnPostResume();
        try
        {
            var decor = Window?.DecorView;
            if (decor != null)
            {
                decor.Post(() => releaseDeferredAuthNow());
            }
            else
            {
                releaseDeferredAuthNow();
            }
        }
        catch (Exception e)
        {
            Logging.error("OnPostResume: could not schedule releaseDeferredAuth: " + e);
        }
    }

    private void releaseDeferredAuthNow()
    {
        try
        {
            SPIXI.Meta.SLockDiag.mark("resume/activity-resumed",
                "lifecycle=" + Lifecycle.CurrentState);
            (Microsoft.Maui.Controls.Application.Current as App)?.releaseDeferredAuth();
        }
        catch (Exception e)
        {
            Logging.error("releaseDeferredAuthNow failed: " + e);
        }
    }

    protected override void OnPause()
    {
        // #461: before the capture the system is about to take.
        applyRecentsPrivacy();
        try
        {
            /* ★ AUDIT MINOR-4: OnPause is not the same event as "the user left the app".
             * ResizeableActivity and SupportsPictureInPicture are both on, and in either
             * of those a pause means the user tapped the OTHER pane — Spixi is still
             * visible, so presenting a lock there would put one on screen while they
             * are looking at it, on every tap. Rotation and theme changes are already
             * safe: ConfigurationChanges above absorbs them without a pause. */
            if (Build.VERSION.SdkInt >= BuildVersionCodes.N
                && (IsInMultiWindowMode || IsInPictureInPictureMode))
            {
                base.OnPause();
                return;
            }
            (Microsoft.Maui.Controls.Application.Current as App)?.lockOnPause();
        }
        catch (Exception e)
        {
            Logging.error("OnPause: lockOnPause failed: " + e);
        }
        base.OnPause();
    }

    protected override void OnActivityResult(int requestCode, Result resultCode, Intent? intent)
    {
        base.OnActivityResult(requestCode, resultCode, intent);

        if (requestCode == PickImageId)
        {
            if ((resultCode == Result.Ok) && (intent != null))
            {
                Android.Net.Uri uri = intent.Data;

                // ★ S9 (V-14 / #1200): a content uri's PATH is not a file — it is never handed on (the avatar callers read the stream)
                SpixiImageData spixi_img_data = new SpixiImageData() { name = Path.GetFileName(uri.Path), path = "", stream = ContentResolver.OpenInputStream(uri) };

                // Set the Stream as the completion of the Task
                PickImageTaskCompletionSource.SetResult(spixi_img_data);
            }
            else
            {
                PickImageTaskCompletionSource.SetResult(null);
            }
        }
        else if (requestCode == PickImagesId)
        {
            /* ★ S9 (#1244): the multi-photo pick. One content-resolver stream per picked uri for the first PickImagesMax items
             * (a uri that cannot be opened → an entry with no stream: the caller reports `decode`); an EMPTY entry per extra
             * item (the caller reports `tooMany`). The uri's path is never kept. Cancel → an empty list. Never throws. */
            System.Collections.Generic.List<SpixiImageData> picked = new System.Collections.Generic.List<SpixiImageData>();
            try
            {
                if (resultCode == Result.Ok && intent != null)
                {
                    System.Collections.Generic.List<Android.Net.Uri> uris = new System.Collections.Generic.List<Android.Net.Uri>();
                    ClipData? clip = intent.ClipData;
                    if (clip != null)
                    {
                        for (int i = 0; i < clip.ItemCount; i++)
                        {
                            Android.Net.Uri? u = clip.GetItemAt(i)?.Uri;
                            if (u != null)
                            {
                                uris.Add(u);
                            }
                        }
                    }
                    else if (intent.Data != null)
                    {
                        uris.Add(intent.Data);
                    }
                    for (int i = 0; i < uris.Count; i++)
                    {
                        Stream? st = null;
                        if (i < PickImagesMax)
                        {
                            try
                            {
                                st = ContentResolver?.OpenInputStream(uris[i]);
                            }
                            catch (Exception e)
                            {
                                Logging.warn("Photo pick: a picked item could not be opened (" + e.GetType().Name + ")");
                            }
                        }
                        picked.Add(new SpixiImageData() { name = "", path = "", stream = st });
                    }
                }
            }
            catch (Exception e)
            {
                Logging.warn("Photo pick: the result could not be read (" + e.GetType().Name + ")");
            }
            PickImagesTaskCompletionSource?.TrySetResult(picked);
            PickImagesTaskCompletionSource = null;
        }
        else if (requestCode == SaveFileId)
        {
            (string filePath, TaskCompletionSource<string>? end) = SaveFile;
            Android.Net.Uri? uri = resultCode == Result.Ok ? intent?.Data : null;
            if (uri == null)
            {
                end?.TrySetResult(S11MediaRules.SaveCancel);
            }
            else
            {
                /* ★ S11 G3 (#1263 MINOR-8): the copy runs OFF the UI thread (a 20 MB photo or a backup must not stall the
                 * frame); the path is read here, on the main thread, before the task starts. */
                _ = Task.Run(() =>
                {
                    bool saved = SaveFileToUri(uri, filePath);
                    end?.TrySetResult(saved ? S11MediaRules.SaveOk : S11MediaRules.SaveFail);
                });
            }
        }
        else if (BackupSaveRules.isSave(requestCode))
        {
            endBackupSave(requestCode, resultCode == Result.Ok, intent?.Data);
        }
    }

    /* The end of Save for a BACKUP (SFileOperations.saveBackup): cancelled, written or failed. The copy runs off the UI thread. No save waits
     * when the app was ended while the picker was open: the wallet file is still there and is copied; the account backup is gone (Node deletes it at
     * each start), so its new, empty document goes and the user hears it. */
    private void endBackupSave(int code, bool picked, Android.Net.Uri? uri)
    {
        BackupSaveRules.Save? save = BackupSaveRules.take(code);
        if (!picked)
        {
            save?.end.TrySetResult(S11MediaRules.SaveCancel);
            return;
        }
        ContentResolver? files = ContentResolver;
        string account = BackupPage.openAccount();   // whose wallet file is there now, not when the copy ends
        _ = Task.Run(() =>
        {
            string outcome = BackupSaveRules.copy(
                () => save?.data ?? (BackupSaveRules.isWalletFile(code) ? File.ReadAllBytes(Path.Combine(SPIXI.Meta.Config.spixiUserFolder, SPIXI.Meta.Config.walletFile)) : null),
                mode => files!.OpenOutputStream(uri!, mode),
                () => documentSize(files!, uri!),
                () => Android.Provider.DocumentsContract.DeleteDocument(files!, uri!),
                out string why);
            if (why != "") Logging.warn("backup: the file could not be written (" + why + ")");
            if (save != null) save.end.TrySetResult(outcome);
            else _ = BackupPage.recordBackupIfSaved(outcome, account);
        });
    }

    /** -1 = the provider does not say. */
    private static long documentSize(ContentResolver files, Android.Net.Uri uri)
    {
        var row = files.Query(uri, new[] { "_size" }, null, null, null);
        try { return row != null && row.MoveToFirst() && !row.IsNull(0) ? row.GetLong(0) : -1; }
        finally { row?.Close(); }
    }

    private bool SaveFileToUri(Android.Net.Uri uri, string filePath)
    {
        try
        {
            using (var inputStream = File.OpenRead(filePath))
            using (var outputStream = ContentResolver.OpenOutputStream(uri))
            {
                inputStream.CopyTo(outputStream);
            }
            return true;
        }
        catch (Exception ex)
        {
            Logging.error($"Error saving file: {ex.Message}");
            return false;
        }
    }

    protected override void OnNewIntent(Intent? intent)
    {
        base.OnNewIntent(intent);

        /* ★ NOTIF-3 (Damir: tapping a notification is slow and shows the chat list first).
         * The old body was `await Task.Delay(500)` and then the handler — a blind, fixed
         * wait chosen for the worst case, paid on EVERY tap. It is replaced by a bounded
         * retry that fires as soon as the app can actually take the navigation, so the
         * common case (the app is warm and HomePage exists) costs one UI tick instead of
         * half a second. */
        MainThread.BeginInvokeOnMainThread(() => handleNotificationIntent(intent));
#if SPIXI_DEV_COEXIST
        readPerfB1Extra(intent);   // ★ perfb1toggle (#1595): the same store as OnCreate; no restart, no navigation
        SPIXI.MemProbe.onIntent(intent);   // the [P1] mem line of the adb script (the memtag extra); log only, no navigation
#endif
    }

#if SPIXI_DEV_COEXIST
    /* ★ perfb1toggle (#1595, dev build only): the adb walk sets the four switches of batch 1a by ONE string extra on the
     * launch intent (the name: PerfB1ExtraRules.ExtraName). This activity is exported, so any app on the phone can send it:
     * SpixiFlags.storePerfB1Extra stores only with dev mode on and the exact CANON, and logs one fixed line; nothing here
     * logs, keeps or forwards the value. A hostile intent can throw at unparcel (a foreign Parcelable in the extras), so the
     * read is caught whole and does nothing. Store only: no restart, no navigation, no flag of this process changes.
     * One-shot (#46 r1 S-app-1 / B-4): Android hands the SAME launch intent to a re-created activity and to a launch from
     * Recents, so OnCreate reads only when `bundle == null` and an intent marked LaunchedFromHistory is never read. */
    private static void readPerfB1Extra(Intent? intent)
    {
        try
        {
            if (intent == null || (intent.Flags & ActivityFlags.LaunchedFromHistory) != 0)
            {
                return;
            }
            string? value = intent.GetStringExtra(PerfB1ExtraRules.ExtraName);
            if (value != null)
            {
                SpixiFlags.storePerfB1Extra(value);
            }
        }
        catch (Exception)
        {
        }
    }
#endif

    /* ★ NOTIF-3: how long to keep trying, and how often. The retry exists for the cold
     * case only — HomePage is not constructed yet because the user is still on the lock or
     * the launch flow. `App.startingScreen` remains the backstop for anything longer than
     * this window, exactly as before, so the ceiling is a giving-up point for the FAST
     * path and never a deadline for the navigation itself. */
    private const int NOTIF_NAV_RETRY_MS = 100;
    private const int NOTIF_NAV_MAX_MS = 5000;

    void handleNotificationIntent(Intent? intent)
    {
        if (intent?.Extras != null && intent.Extras.ContainsKey("fa"))
        {
            string? chatId = intent.Extras.GetString("fa");
            if (!string.IsNullOrEmpty(chatId))
            {
                /* ★ NOTIF-3 — the real finding, and it is not a routing bug.
                 *
                 * `App.startingScreen` is a POLLED GLOBAL: it was read by
                 * `HomePage.updateScreen()`, which runs on a 1 Hz timer. So a tap could
                 * sit for up to a full second after the 500 ms delay above with the chat
                 * list on screen, doing nothing, before the tick noticed. That is the
                 * "slow, and it shows the chat list first" Damir reported.
                 *
                 * The global STAYS — it is the pre-login backstop (AND-1 #329: a tap
                 * before the user has unlocked must not construct HomePage, and the
                 * post-login construction consumes it) and iOS sets it too. What changes
                 * is that the app no longer WAITS for a poll to notice: it drives the
                 * navigation the moment a HomePage exists. Setting the global first keeps
                 * the two paths idempotent — whichever gets there first clears it, and
                 * `updateScreen` re-reads "" and does nothing. */
                App.startingScreen = chatId;
                tryNavigateToChat(0);
            }
        }
    }

    private void tryNavigateToChat(int elapsedMs, int underLock = 0)
    {
        try
        {
            // Nothing left to do: the poll, a previous retry, or the post-login
            // construction already consumed it.
            if (App.startingScreen == "")
            {
                return;
            }

            /* ⚠ AUDIT MINOR: do NOT drive the navigation while a lock is on screen.
             * `updateScreen()` CONSUMES App.startingScreen before it navigates
             * (HomePage:2490), and `pushPageLoaded` fails closed while a modal overlay is up
             * — so firing here would clear the deep link and drop the chat, leaving the user
             * on the chat list after unlocking. Returning without consuming keeps the
             * address for the next tick, which is the behaviour the user expects. This is
             * cheaper than it looks: the retry below re-checks every 100 ms.
             * ⚠ Presentation-only, and it does NOT touch the lock: it reads two existing
             * predicates and decides whether to navigate. The lock is log-only this batch. */
            // The lock of a pause is a modal page of its own. While a lock is up the tries go on and do not count (one a second after the first 50): the user can take his time.
            bool locked = SpixiContentPage.isLockStaging() || (Microsoft.Maui.Controls.Application.Current as App)?.isAppLockActive == true;
            if (locked || SpixiContentPage.hasModalOverlay())
            {
                if (locked || elapsedMs < NOTIF_NAV_MAX_MS)
                {
                    MainThread.BeginInvokeOnMainThread(async () =>
                    {
                        await Task.Delay(underLock < 50 ? NOTIF_NAV_RETRY_MS : 1000);
                        tryNavigateToChat(locked ? elapsedMs : elapsedMs + NOTIF_NAV_RETRY_MS, locked ? underLock + 1 : 0);
                    });
                }
                return;
            }

            HomePage? home = HomePage.InstanceOrNull();
            if (home != null)
            {
                // updateScreen() consumes App.startingScreen and performs the navigation.
                // Called directly rather than waited for: same code path, no 1 Hz wait.
                home.updateScreen();
                return;
            }

            if (elapsedMs >= NOTIF_NAV_MAX_MS)
            {
                // Give up on the fast path only. App.startingScreen is still set, so the
                // page consumes it whenever it is finally built — the pre-#NOTIF-3
                // behaviour, unchanged.
                return;
            }

            MainThread.BeginInvokeOnMainThread(async () =>
            {
                await Task.Delay(NOTIF_NAV_RETRY_MS);
                tryNavigateToChat(elapsedMs + NOTIF_NAV_RETRY_MS);
            });
        }
        catch (Exception e)
        {
            // A failure here must never take down the activity: the backstop still holds.
            Logging.error("tryNavigateToChat failed: " + e.GetType().Name);
        }
    }

    // Fix Edge to Edge
    private class InsetsListener : Java.Lang.Object, AndroidX.Core.View.IOnApplyWindowInsetsListener
    {
        public WindowInsetsCompat? OnApplyWindowInsets(View? v, WindowInsetsCompat? insets)
        {
            if (insets == null)
            {
                return null;
            }

            // Get system bars (status + navigation) and IME (keyboard) insets
            var sysInsets = insets.GetInsets(WindowInsetsCompat.Type.SystemBars());
            var imeInsets = insets.GetInsets(WindowInsetsCompat.Type.Ime());

            if (sysInsets != null && imeInsets != null)
            {
                if (v is ViewGroup vg)
                {
                    /* ★ AND-7 (#401): NO TOP PADDING. The page tree — and therefore every
                     * WebView — now reaches y=0, so the launch gradient, the wallet hero
                     * and each shell's own topbar surface paint under the status bar.
                     * The inset is published below and consumed in CSS.
                     *
                     * ⚠ The IME leg of the bottom padding is deliberately KEPT. The Android
                     * keyboard behaviour was measured and settled in #334/AND-16 on exactly
                     * this mechanism (adjustResize shrinks innerHeight because this padding
                     * shrinks the content view). ★ AND-45 (Session Y) moved ONLY the nav-bar
                     * leg into CSS (`--safe-bottom`, a CONSTANT the shells add themselves), so
                     * the root pads the keyboard's height ABOVE the bar: with the keyboard up
                     * root (ime − navBar) + shell (navBar) = ime, with it down 0 + navBar. The
                     * bottom chrome sits at the same screen edge in both states and nothing
                     * is pushed on a keyboard round. (An IME inset always covers the bar;
                     * Math.Max is the belt for a ROM that reports otherwise.) */
                    int imeLeg = imeInsets.Bottom > 0 ? Math.Max(0, imeInsets.Bottom - sysInsets.Bottom) : 0;
                    vg?.SetPadding(0, 0, 0, imeLeg);
                }

                Insets = new Thickness(sysInsets.Left, sysInsets.Top, sysInsets.Right, Math.Max(imeInsets.Bottom, sysInsets.Bottom));

                // ★ AND-7: the AUTHORITATIVE value — it replaces the bootstrap estimate
                // MainApplication registered before the MAUI app existed.
                float density = 1f;
                try { density = v?.Resources?.DisplayMetrics?.Density ?? 1f; }
                catch (Exception) { density = 1f; }
                if (density <= 0f) density = 1f;
                publishTopInset(sysInsets.Top / density, true);
                // ★ AND-45 (Session Y): the nav-bar inset, keyboard-independent (see publishBottomInset).
                publishBottomInset(sysInsets.Bottom / density, true);
                // ★ #922: the side insets (a side-edge nav bar / a cutout in landscape), pushed live on change.
                // ★ #926 (r-review MINOR-7): SystemBars() does NOT include the display cutout, and with
                // target SDK 35 the window draws into a landscape cutout — so the "cutout lands left or
                // right" case #922 described was never published. Max of the bar and the cutout, per side.
                int cutLeft = 0, cutRight = 0;
                try
                {
                    var cut = insets.GetInsets(WindowInsetsCompat.Type.DisplayCutout());
                    if (cut != null) { cutLeft = cut.Left; cutRight = cut.Right; }
                }
                catch (Exception) { }
                publishSideInsets(Math.Max(sysInsets.Left, cutLeft) / density, Math.Max(sysInsets.Right, cutRight) / density, true);
            }

            return WindowInsetsCompat.Consumed; // We've handled insets manually
        }

        // Optional override for older Android versions
        public WindowInsets? OnApplyWindowInsets(View? v, WindowInsets? insets)
        {
            return v?.OnApplyWindowInsets(insets);
        }
    }

    // Picture in picture
    /*protected override void OnUserLeaveHint()
    {
        base.OnUserLeaveHint();

        if (Build.VERSION.SdkInt >= BuildVersionCodes.O)
        {
            //App.isInForeground = false;
            //Node.pause();
            var aspectRatio = new Android.Util.Rational(16, 9);
            var pipParams = new PictureInPictureParams.Builder()
                .SetAspectRatio(aspectRatio)
                .Build();

            EnterPictureInPictureMode(pipParams);
        }
    }*/
}
