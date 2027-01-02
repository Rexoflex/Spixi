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

/* The launcher icon is the pair that the build makes from MauiIcon in Spixi.csproj (@mipmap/appicon, @mipmap/appicon_round), so one SVG source
 * gives the icon of each platform. Do not commit a launcher icon set beside it: the build shows only one of the two, and nothing says which. */
[Activity(Label = SPIXI.Meta.AppEdition.Name,   // the name under the icon: a launcher shows the label of the activity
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
    public const int PickImagesId = 1002;   // the chat's multi-photo pick (SFilePicker.PickImagesAsync)
    /** The file that the open "Save as" picker is for, and who hears the end. Static: the answer can reach an activity that the system made again. */
    public static (string path, TaskCompletionSource<string>? end) SaveFile { get; set; }

    public TaskCompletionSource<SpixiImageData?> PickImageTaskCompletionSource { set; get; }
    /* Static: the answer can reach an activity that the system made again. The pick of the chat then still ends, and its page does not stay busy. */
    public static TaskCompletionSource<System.Collections.Generic.List<SpixiImageData>>? PickImagesTaskCompletionSource { set; get; }
    public static int PickImagesMax { set; get; } = 10;
    internal static MainActivity Instance { get; private set; }
    public static Thickness? Insets = null;

    /* The height of the top system bar in CSS pixels (Android gives physical pixels: divided by the density). The window draws from edge to edge and
     * the root view has no top padding, so each shell pads itself with this value: *SL{AndroidInsetTop} for its first frame, `setInsetTop` when it
     * changes. env(safe-area-inset-top) cannot carry it: on Android it reports the display cutout only. */
    public static double TopInsetDip = 0;

    /* The height of the navigation bar in CSS pixels, for the shells (*SL{AndroidInsetBottom} and a `setInsetBottom` push); base.css puts it into
     * `--safe-bottom`. So the composer, the bottom navigation, sheets and toasts paint their own surface under the transparent bar.
     * ⚠ It is the navigation bar and nothing else, and it stays the same while the keyboard is up: the root view pads the part of the keyboard above
     * the bar (InsetsListener), the shells pad the bar, and the two add up. So nothing is pushed when the keyboard moves; a value that followed the
     * keyboard would reach the page some frames after the new layout, and the composer would jump. */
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

    /* The side insets (a 3-button bar or a display cutout on a side edge, after a rotation), published like the bottom one: *SL{AndroidInsetLeft} /
     * *SL{AndroidInsetRight} for the first frame, `setInsetSides` to each live shell when they change. The keyboard is not in them. The root view is
     * not padded by them; the shells use `--safe-left` and `--safe-right`. */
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

    /* The top inset, published like the bottom one: *SL{AndroidInsetTop} is in the first frame of each document, so no shell paints a frame under the
     * status bar; `setInsetTop` goes to each live shell when the value changes (the status bar has another height after a rotation on a phone with a
     * cutout). SpixiContentPage.applyPlatformPageChrome sends it again for each page: that covers a document that was not live at the change. */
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
    /* The boot hold: a native cover over the first frames of the content at a cold start. home.html starts with a cover of its own (`.app-boot`);
     * without this one the user would see the splash, then that cover, then the home page. It shows the ground of the splash and goes away at once
     * when home.html has removed its cover (`ixian:bootDropped` → releaseBootHold("dropped")), or after BootHoldCapMs ("cap").
     * One time in a process, and only when App made HomePage the first page: the other first pages send no `bootDropped`. It lies ON TOP of the
     * content, which goes on drawing. Do not stop the draw of the content instead: Chromium's frames can stop with it, and the page then never says
     * that its cover is gone. It is on the decor view, so SetContentView of MAUI does not remove it. Main thread. */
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
                /* From Android 12 the system draws the splash (windowSplashScreenBackground and the icon of values-v31). The size and the mask of its
                 * icon cannot be copied here exactly, and a mark of another size would jump: so the cover is the background colour of the theme, with
                 * no mark. */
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

    /** The windowSplashScreenBackground of the theme (API 31 and newer; it follows the night qualifier), else #175595. */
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

    /** Removes the cover. `why`: "dropped" (home.html removed its own cover) or "cap" (the time is over). A second call does nothing. Main thread. */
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

    /* One way for "back" on each Android version. With predictive back (Android 16, targetSdk 36) the system asks the OnBackPressedDispatcher, not
     * Activity.OnBackPressed, and MAUI enables its own callback only while it has a modal page or more than one page in the stack. The overlays of
     * HomePage are neither. So this callback is always enabled and runs MAUI's own handlers (AndroidLifecycle.OnBackPressed →
     * page.OnBackButtonPressed) through the public ILifecycleEventService.InvokeEvents; the key of the event is the name of the delegate type.
     * Not handled → the task goes to the background, and the activity is not finished. The price: the chats list has no system preview animation of
     * "back to home". */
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
                        /* The task did not move: the framework default runs, so "back" always does something. This callback is off for that one
                         * dispatch, else it would get the same "back" again, and it is on again before the method returns. */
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

    /* The key path of older Android versions (no predictive back). The base method would run MAUI's handlers and then the dispatcher, which runs them
     * again through SpixiBackCallback. Straight to the dispatcher: each "back" is handled one time. */
    [Obsolete]
#pragma warning disable 809
    public override void OnBackPressed()
#pragma warning restore 809
    {
        OnBackPressedDispatcher.OnBackPressed();
    }

    /* The time of the last touch (TickCount64, ms). The warm-up of a hidden WebView waits until the user has not touched the screen for a while
     * (SpixiContentPage.inputIdleWaitMs → WarmIdleRules). Only the time: no position and no log. Written and read on the UI thread. */
    internal static long lastTouchMs { get; private set; }

    public override bool DispatchTouchEvent(MotionEvent? e)
    {
        lastTouchMs = System.Environment.TickCount64;   // System.: Android.OS has an Environment type too (CS0104)
        return base.DispatchTouchEvent(e);
    }

    protected override void OnCreate(Bundle? bundle)
    {
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActIn);
        /* The theme "System" follows a change that came while there was no activity. MAUI reads the theme of the phone when it makes the Application,
         * then only in OnConfigurationChanged of an activity: a process that a push started at night would still be dark in the morning. Here MAUI
         * reads it again; a change raises its own event, and the handler in App.xaml.cs pushes the theme. The pages that exist hold documents of the
         * old theme, and the views of this activity load them after this point: so the documents are made again here. No push since the documents
         * were made: nothing is made again. It stands before `Instance`: the handler also paints the system bars of Instance, and this activity has
         * no window content yet. With no activity before this one that step paints nothing; setEdgeToEdge below paints the bars. */
        IPlatformApplication.Current?.Application?.ThemeChanged();
        if (UIHelpers.documentsHaveOldTheme)
        {
            UIHelpers.reloadAllPages();
        }
        Instance = this;

        base.OnCreate(bundle);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActBase);

        // Added after base.OnCreate, where MAUI adds its callback: the dispatcher asks the last one first. No field is needed: the dispatcher holds
        // the Java callback, and that keeps the managed object alive.
        OnBackPressedDispatcher.AddCallback(this, new SpixiBackCallback(this));

        // Removes old copies from the Share folder (<cache>/share/, older than an hour). One time in a process; never throws.
        SFileOperations.sweepShareFolder(this);

#if DEBUG
        // The app's WebViews are visible in chrome://inspect (Debug builds only).
        Android.Webkit.WebView.SetWebContentsDebuggingEnabled(true);
#endif

        CrossFingerprint.SetCurrentActivityResolver(() => this);

        SpixiLocalization.addCustomString("Platform", "Xamarin-Droid");

        // Opt into edge-to-edge drawing
        WindowCompat.SetDecorFitsSystemWindows(Window, false);

        Window?.SetStatusBarColor(Android.Graphics.Color.Transparent);
        Window?.SetNavigationBarColor(Android.Graphics.Color.Transparent);
        /* From API 29 the system paints its own translucent layer under a transparent navigation bar with 3 buttons. The shells paint their own
         * surface there (`--safe-bottom`), and SPlatformUtils.setEdgeToEdge picks the tone of the buttons for it: so that layer is off. */
        if (OperatingSystem.IsAndroidVersionAtLeast(29) && Window != null)
        {
            Window.NavigationBarContrastEnforced = false;
        }

        // The tone of the bar icons (light or dark) follows the theme: SPlatformUtils.setEdgeToEdge below.

        var rootView = FindViewById(Android.Resource.Id.Content);

        if (rootView != null)
        {
            ViewCompat.SetOnApplyWindowInsetsListener(rootView, new InsetsListener());
            SPlatformUtils.setEdgeToEdge();
        }
        // End of edge-to-edge setup

        SPIXI.P1Perf.coldDraw(this);
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActHold);
        startBootHold(rootView);

        if (ContextCompat.CheckSelfPermission(Instance, Manifest.Permission.Camera) != Permission.Granted)
        {           
            Permissions.RequestAsync<Permissions.Camera>();
            //Permissions.RequestAsync<Permissions.Microphone>();
            //Permissions.RequestAsync<Permissions.Media>();
        }
        Permissions.RequestAsync<Permissions.StorageWrite>();

        SPIXI.P1Perf.cold(SPIXI.ColdMark.ActOut);
        handleNotificationIntent(Intent);
#if SPIXI_DEV_COEXIST
        if (bundle == null)   // a new activity only: one that the system makes again gets the same launch intent
        {
            readPerfB1Extra(Intent);   // store only, acts at the next start
        }
#endif
    }

    /* With the app lock on, the system takes no picture of the window for the app switcher. It draws the same picture in the animation back into the
     * app, before any code of the app runs, so no cover of ours can stand in front of it.
     * SetRecentsScreenshotEnabled is there from API 33. It does not stop the user's own screenshots; FLAG_SECURE would. Set in both directions, at
     * each resume and at each pause: the lock can be turned on in Settings with no resume before the next pause. */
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
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ResumeIn);
        base.OnResume();
        applyRecentsPrivacy();   // in step with the setting of the app lock
        /* A log line for the theme: `req` = the theme that MAUI has, `baked` = the theme of the documents, then the night mode of the phone. A change
         * that came in the background shows here as a difference. Names of enums and fixed words only. */
        try
        {
            Logging.info("[THEME] resume req=" + Microsoft.Maui.Controls.Application.Current?.RequestedTheme
                + " baked=" + S16FixRules.themeWord(SpixiLocalization.getLocalizedString("SpixiThemeName"))
                + " " + S16FixRules.androidCfgWords(this));
        }
        catch (Exception)
        {
        }
        SPIXI.P1Perf.cold(SPIXI.ColdMark.ResumeOut);
    }

    /* The question for the fingerprint or the pattern of a held lock starts here, not in OnResume. It needs a host that is RESUMED
     * (androidx.biometric commits a fragment, the device credential opens an activity of its own). Inside OnPostResume the lifecycle may not say
     * RESUMED yet; the work that is posted here runs after it does.
     * ⚠ View.Post always queues the work for a later message. MainThread.BeginInvokeOnMainThread does not: called on the main thread, it runs the
     * action at once, inside the resume. The `lifecycle=` word in the log must say RESUMED. */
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
        /* Before base.OnPause: the system takes its picture of the window after it, and the lock has to be the last frame that the app draws
         * (App.lockOnPause). OnPause, not OnStop (where MAUI raises Application.OnSleep): at OnStop the window does not draw any more. */
        applyRecentsPrivacy();
        try
        {
            /* In a split screen and in picture-in-picture a pause says only that the user touched the other app: Spixi is still on the screen, so no
             * lock. A rotation or a change of the theme brings no pause: ConfigurationChanges (at the class) takes it. */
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

                // The path of a content uri is not a file: it is not handed on, the callers read the stream.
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
            /* The multi-photo pick: one entry for each picked photo. The first PickImagesMax have a stream (none when the uri cannot be opened: the
             * caller reports `decode`); the ones above it have none (the caller reports `tooMany`). The path of a uri is not kept. Cancelled = an
             * empty list. Never throws. */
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
                /* The copy runs off the UI thread: a large photo or a backup must not stop the screen. The path is read here, on the main thread,
                 * before the task starts. */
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

        // No fixed wait: tryNavigateToChat asks HomePage at once. It tries again for some seconds while there is no HomePage or a page lies over it,
        // and for as long as a lock is up. After that the timer of HomePage goes on.
        MainThread.BeginInvokeOnMainThread(() => handleNotificationIntent(intent));
#if SPIXI_DEV_COEXIST
        readPerfB1Extra(intent);   // stores only, as in OnCreate
        SPIXI.MemProbe.onIntent(intent);   // the [P1] mem line of the adb script (the memtag extra); log only, no navigation
#endif
    }

#if SPIXI_DEV_COEXIST
    /* Developer build only: a test script sets four switches by one string extra on the launch intent (its name: PerfB1ExtraRules.ExtraName). This
     * activity is exported, so the value is input from outside: SpixiFlags.storePerfB1Extra stores it only in developer mode and only in its exact
     * form, and nothing here logs, keeps or forwards it. To read an extra can throw (a class that this app does not know): the whole read is caught.
     * It only stores: no restart, no navigation, no switch of this process changes. Android gives the same launch intent to an activity that it makes
     * again and to a start from Recents: so OnCreate reads it only with `bundle == null`, and an intent marked LaunchedFromHistory is not read. */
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

    /* The tries of tryNavigateToChat: one each NOTIF_NAV_RETRY_MS, for at most NOTIF_NAV_MAX_MS (HomePage is not there yet, or a page lies over it).
     * After that App.startingScreen still holds the chat: HomePage opens it at its timer, or drops it when the contact stays unknown. */
    private const int NOTIF_NAV_RETRY_MS = 100;
    private const int NOTIF_NAV_MAX_MS = 5000;

    void handleNotificationIntent(Intent? intent)
    {
        if (intent?.Extras != null && intent.Extras.ContainsKey("fa"))
        {
            string? chatId = intent.Extras.GetString("fa");
            if (!string.IsNullOrEmpty(chatId))
            {
                /* App.startingScreen holds the chat until a page can open it: a tap can come before the user has unlocked, when there is no HomePage
                 * yet. HomePage.updateScreen reads it at its timer (every 2 seconds) and clears it; iOS sets it too. The chat must not wait for that
                 * timer: so the tries below call updateScreen themselves. Set first, so the two ways cannot open it two times: the first one clears
                 * it, the second one finds "". */
                App.startingScreen = chatId;
                tryNavigateToChat(0);
            }
        }
    }

    private void tryNavigateToChat(int elapsedMs, int underLock = 0)
    {
        try
        {
            // Opened already: by the timer or by an earlier try.
            if (App.startingScreen == "")
            {
                return;
            }

            /* Not while a lock or another modal page is up: SpixiContentPage.pushPageLoaded opens no page under it. The address stays, and the tries
             * go on. The lock of a pause is a modal page of its own (isAppLockActive). While a lock is up the tries do not count (one a second after
             * the first 50): an unlock can take a while. This only reads the state of the lock. */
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
                // updateScreen() reads App.startingScreen and opens the chat. Called here and not left to the timer: the same code path, no wait.
                home.updateScreen();
                return;
            }

            if (elapsedMs >= NOTIF_NAV_MAX_MS)
            {
                // The tries end here. App.startingScreen is still set: HomePage opens the chat when it is there.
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
                    /* No top padding: the page tree starts at the top edge of the screen, and each shell paints its own surface under the status bar
                     * with the inset that is published below.
                     * The bottom padding is the part of the keyboard ABOVE the navigation bar: it makes the content view smaller, and so the
                     * innerHeight of the page. The shells add the bar themselves (`--safe-bottom`, the same with and without the keyboard): (ime −
                     * bar) + bar = ime. So the bottom of the page stays right and nothing is pushed when the keyboard moves. Math.Max is for a system
                     * that reports a keyboard lower than the bar. */
                    int imeLeg = imeInsets.Bottom > 0 ? Math.Max(0, imeInsets.Bottom - sysInsets.Bottom) : 0;
                    vg?.SetPadding(0, 0, 0, imeLeg);
                }

                Insets = new Thickness(sysInsets.Left, sysInsets.Top, sysInsets.Right, Math.Max(imeInsets.Bottom, sysInsets.Bottom));

                // The real value. MainApplication gave an estimate before there was a window.
                float density = 1f;
                try { density = v?.Resources?.DisplayMetrics?.Density ?? 1f; }
                catch (Exception) { density = 1f; }
                if (density <= 0f) density = 1f;
                publishTopInset(sysInsets.Top / density, true);
                // The navigation bar without the keyboard (see BottomInsetDip).
                publishBottomInset(sysInsets.Bottom / density, true);
                // The sides: the bar or the display cutout, the larger one. SystemBars() does not hold the cutout, and the window draws into it in
                // landscape.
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
