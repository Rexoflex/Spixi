using Android.App;
using Android.Content;
using Android.Media;
using IXICore.Meta;
using Microsoft.Maui.Storage;
using SPIXI;
using SPIXI.Interfaces;
using System;
using System.Threading.Tasks;

namespace Spixi
{
    public class SPlatformUtils
    {
        static object ringtoneLock = new object();

        static MediaPlayer? ringtone = null;
        static MediaPlayer? dialtonePlayer = null;


        public static System.IO.Stream getAsset(string path)
        {
            Task<System.IO.Stream> task = Task.Run<System.IO.Stream>(async () => await FileSystem.Current.OpenAppPackageFileAsync(path));
            return task.Result;
        }

        public static string getAssetsBaseUrl()
        {
            return "file:///android_asset/";
        }

        public static string getAssetsPath()
        {
            throw new System.NotImplementedException();
        }

        public static string getHtmlBaseUrl()
        {
            return SPIXI.Meta.Config.spixiUserFolder + "/html/";
        }

        public static string getHtmlPath()
        {
            return SPIXI.Meta.Config.spixiUserFolder + "/html";
        }

        /* The context of the PROCESS. A push can start the process with no activity, and a call can come then: `MainActivity.Instance` is null there.
         * This one lives from Application.OnCreate to the end of the process, and permission checks, GetSystemService and Assets accept it. Use it
         * for all of those. Only what belongs to an activity (VolumeControlStream, RequestPermissions, Window, FindViewById) needs MainActivity, and
         * each such place tests it for null. */
        public static Android.Content.Context appContext()
        {
            Android.Content.Context? ctx = null;
            try
            {
                ctx = Microsoft.Maui.ApplicationModel.Platform.AppContext;
            }
            catch (Exception)
            {
                // The application object is not ready. The Activity is the only fallback.
            }
            /* `MainActivity.Instance` is null before its OnCreate, though its type does not say so. An exception with a clear text is better than a
             * null context for the caller; each caller, or the one above it, catches. */
            if (ctx == null)
            {
                Android.Content.Context? act = MainActivity.Instance;
                if (act == null)
                {
                    throw new InvalidOperationException("No Android context is available yet (#573).");
                }
                return act;
            }
            return ctx;
        }

        public static void startRinging()
        {
            lock (ringtoneLock)
            {
                if (ringtone != null)
                {
                    return;
                }

                try
                {
                    bool ring = true;

                    NotificationManager nm = (NotificationManager)appContext().GetSystemService(Context.NotificationService)!;
                    InterruptionFilter int_filter = nm.CurrentInterruptionFilter;
                    if (int_filter != InterruptionFilter.Priority && int_filter != InterruptionFilter.All)
                    {
                        ring = false;
                    }


                    AudioManager am = (AudioManager)appContext().GetSystemService(Context.AudioService)!;
                    if (am.RingerMode != RingerMode.Normal)
                    {
                        ring = false;
                    }

                    // With no activity the volume keys are not changed; the phone still rings.
                    MainActivity? ringActivity = MainActivity.Instance;
                    if (ringActivity != null)
                    {
                        ringActivity.VolumeControlStream = Android.Media.Stream.Ring;
                    }

                    if (ring)
                    {
                        ringtone = playSoundFromAssets("sounds/default_ringtone.mp3");
                        ringtone.Looping = true;
                        ringtone.Start();
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occurred in startRinging: " + e);
                    ringtone = null;
                }
            }
        }

        /* What this platform can do for the buttons of a call. CallPage gives it to the call page (setCallCaps): a button shows only when it does
         * something here.
         *   callRings        — there is a local ringtone, so "Silence" has a meaning.
         *   callSpeakerRoute — setSpeakerphone below really changes the output. */
        public const bool callRings = true;
        /* Developer builds only: the change of the output is not tested on enough phones yet. A release build hides the button until this is true
         * there too. */
#if SPIXI_DEV_COEXIST
        public const bool callSpeakerRoute = true;
#else
        public const bool callSpeakerRoute = false;
#endif
        static bool speakerModeTouched = false;

        /** Loudspeaker on/off for the live call. API 31+: the communication-device API
         *  (on = the built-in speaker; off = clear, the system picks earpiece or a
         *  headset). Older: MODE_IN_COMMUNICATION + SpeakerphoneOn, and the mode goes
         *  back to NORMAL on off. Returns false when nothing was applied. */
        public static bool setSpeakerphone(bool on)
        {
            try
            {
                AudioManager am = (AudioManager)appContext().GetSystemService(Context.AudioService)!;
                if (Android.OS.Build.VERSION.SdkInt >= Android.OS.BuildVersionCodes.S)
                {
                    if (!on)
                    {
                        am.ClearCommunicationDevice();
                        return true;
                    }
                    foreach (AudioDeviceInfo d in am.AvailableCommunicationDevices)
                    {
                        if (d.Type == AudioDeviceType.BuiltinSpeaker)
                        {
                            return am.SetCommunicationDevice(d);
                        }
                    }
                    return false;
                }
#pragma warning disable CS0618 // pre-31 route API
                if (on)
                {
                    am.Mode = Mode.InCommunication;
                    speakerModeTouched = true;
                }
                am.SpeakerphoneOn = on;
                if (!on && speakerModeTouched)
                {
                    am.Mode = Mode.Normal;
                    speakerModeTouched = false;
                }
#pragma warning restore CS0618
                return true;
            }
            catch (Exception e)
            {
                Logging.warn("setSpeakerphone: " + e.GetType().Name);
                return false;
            }
        }

        public static void stopRinging()
        {
            lock (ringtoneLock)
            {
                if (ringtone == null)
                {
                    return;
                }

                try
                {
                    if (ringtone.IsPlaying)
                    {
                        ringtone.Stop();
                    }
                    ringtone.Release();
                }
                catch (Exception e)
                {
                    Logging.error("Exception occurred while stopping the ringtone: " + e);
                }
                finally
                {
                    ringtone = null;
                    // The catch above does not cover this block: with no activity an exception here would leave the caller in the middle of its
                    // clean-up.
                    MainActivity? stopActivity = MainActivity.Instance;
                    if (stopActivity != null)
                    {
                        stopActivity.VolumeControlStream = Android.Media.Stream.NotificationDefault;
                    }
                }
            }
        }

        public static void startDialtone(DialtoneType type)
        {
            try
            {
                stopDialtone();
                string toneFile = string.Empty;
                bool shouldLoop = false;

                switch (type)
                {
                    case DialtoneType.busy:
                        toneFile = "sounds/busy_tone.mp3";
                        break;
                    case DialtoneType.dialing:
                        toneFile = "sounds/dialing_tone.mp3";
                        shouldLoop = true;
                        break;
                    case DialtoneType.error:
                        toneFile = "sounds/error_tone.mp3";
                        break;
                    default:
                        return;
                }

                dialtonePlayer = playSoundFromAssets(toneFile);
                dialtonePlayer.SetVolume(0.1f, 0.1f);
                dialtonePlayer.Looping = shouldLoop;
                dialtonePlayer.Start();
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred in startDialtone: " + e);
                dialtonePlayer = null;
            }
        }

        public static void stopDialtone()
        {
            if (dialtonePlayer != null)
            {
                dialtonePlayer.Stop();
                dialtonePlayer.Release();
                dialtonePlayer = null;
            }
        }

        /* The effects that are not in the app: a missing file is reported one time, then each later call returns at once. OpenFd throws for a missing
         * file, and an effect can be played for each message.
         *
         * playEffect plays ONE short sound. Nobody stops it, so it releases its own player at the end. It does not take ringtoneLock: a message must
         * not wait for a call that rings. */
        private static readonly System.Collections.Generic.HashSet<string> missingEffects = new();

        private static bool isMissing(string filePath)
        {
            lock (missingEffects) { return missingEffects.Contains(filePath); }
        }

        private static void markMissing(string filePath)
        {
            lock (missingEffects) { missingEffects.Add(filePath); }
        }

        /* The effect players that sound now. ⚠ The list is what keeps them: without a reference from here the garbage collector can take a player
         * that still plays, and the sound stops in the middle. The ringtone and the dial tone stand in static fields for the same reason. */
        private static readonly System.Collections.Generic.List<MediaPlayer> liveEffects = new();

        public static void playEffect(string filePath)
        {
            if (isMissing(filePath))
            {
                return;   // see missingEffects
            }
            MediaPlayer? player = null;
            Android.Content.Res.AssetFileDescriptor? fd = null;
            // true when Completion has the descriptor: the finally then leaves it open
            bool fdHandedOff = false;
            /* When Start() has returned, the sound plays. From then on nothing may stop it, lose the descriptor or note the file as missing. The
             * place of the statements gives that, not a catch:
             *   · scheduleEffectBelt is called BELOW the try / catch / finally, so an exception from it cannot come into the catch;
             *   · it gets a time and one delegate only: it cannot reach filePath, fd or the player;
             *   · all that it needs is made BEFORE Start(). After Start() stand two assignments, and those cannot throw.
             * beltHandoff is null until Start() has returned: null means that the sound never began, and only then the catch and the finally clean
             * up. */
            int beltMs = 15000;
            Action? beltHandoff = null;
            try
            {
                // With the context of the process: with no activity the file would count as missing until the process ends.
                fd = appContext().Assets?.OpenFd(filePath);
                if (fd == null)
                {
                    markMissing(filePath);
                    return;
                }
                player = new MediaPlayer();
                player.SetDataSource(fd.FileDescriptor, fd.StartOffset, fd.Length);
                player.Prepare();
                // The end of the sound releases the player. It uses the local variable, not the sender of the event: a failed cast would leave the
                // player open.
                MediaPlayer captured = player;
                Android.Content.Res.AssetFileDescriptor capturedFd = fd;
                /* The end of the sound closes the descriptor too, not the finally. One time only: the belt below can also come here. */
                object fdLock = new object();
                bool fdClosed = false;
                Action closeFd = () =>
                {
                    lock (fdLock)
                    {
                        if (fdClosed)
                        {
                            return;
                        }
                        fdClosed = true;
                    }
                    try { capturedFd.Close(); } catch (Exception) { }
                };
                captured.Completion += (s, e) =>
                {
                    lock (liveEffects) { liveEffects.Remove(captured); }
                    try { captured.Release(); } catch (Exception) { }
                    closeFd();
                };
                /* The belt cleans up when Completion never comes. Its time is the length of the clip plus 5 s: at least 15 s (Duration is negative
                 * when the file gives no length), at most 60 s (a wrong length must not put it off for days: nothing else would release the player
                 * then).
                 * ⚠ Limit the length BEFORE the addition: a sum that is too large turns negative, and Task.Delay throws on that. It stands before
                 * Start(), where the outer catch may still clean up. The inner catch keeps a good file whose length cannot be read. */
                try
                {
                    int durationMs = captured.Duration;
                    if (durationMs > 55000)
                    {
                        durationMs = 55000;
                    }
                    if (durationMs > 0 && durationMs + 5000 > beltMs)
                    {
                        beltMs = durationMs + 5000;
                    }
                }
                catch (Exception) { }
                /* The work of the belt, made BEFORE Start(). Completion does not come when the player fails in the middle, and a descriptor that
                 * stays open for each message would in the end stop the sockets and files of the whole app. Each of the two calls acts one time only. */
                Action expireBelt = () =>
                {
                    bool wasLive;
                    lock (liveEffects) { wasLive = liveEffects.Remove(captured); }
                    if (wasLive)
                    {
                        // Completion never came — it would have removed it itself.
                        try { captured.Release(); } catch (Exception) { }
                    }
                    closeFd();
                };
                // In the list BEFORE Start: at no moment does a player sound without a reference.
                lock (liveEffects) { liveEffects.Add(captured); }
                captured.Start();
                /* THE SOUND PLAYS FROM HERE. The two assignments cannot throw, so the catch cannot be reached any more.
                 * ⚠ Put no other statement between Start() and the closing brace: an exception there would stop the sound, lose the descriptor and
                 * note the file as missing until the process ends. */
                fdHandedOff = true;
                beltHandoff = expireBelt;
            }
            catch (Exception e)
            {
                /* The sound did not begin: OpenFd (a missing file), SetDataSource, Prepare or Start threw. A player that was made is released here,
                 * the descriptor in the finally. */
                bool firstMiss = !isMissing(filePath);
                markMissing(filePath);
                /* warn, not trace: the log level of the app drops trace. One line for each file, because the miss is noted. */
                if (firstMiss)
                {
                    Logging.warn("playEffect(" + filePath + ") skipped: " + e.GetType().Name);
                }
                try { player?.Release(); } catch (Exception) { }
                if (player != null)
                {
                    lock (liveEffects) { liveEffects.Remove(player); }
                }
            }
            finally
            {
                /* Only when the sound did not begin. After that Completion closes the descriptor. */
                if (!fdHandedOff)
                {
                    try { fd?.Close(); } catch (Exception) { }
                }
            }
            /* OUTSIDE each try of this method, on purpose: an exception from here cannot reach the catch above. beltHandoff is set only when the
             * sound plays. */
            if (beltHandoff != null)
            {
                scheduleEffectBelt(beltMs, beltHandoff);
            }
        }

        /* Calls `expire` after `delayMs`. It gets nothing else on purpose: with the path or the player in reach, a later change could stop a sound
         * that plays. The catch only writes a log line, with no path in it. It must never call expire(): that releases the player. */
        private static void scheduleEffectBelt(int delayMs, Action expire)
        {
            try
            {
                Task.Delay(delayMs).ContinueWith(_ => expire());
            }
            catch (Exception beltEx)
            {
                try { Logging.warn("playEffect belt not scheduled: " + beltEx.Message); } catch (Exception) { }
            }
        }

        private static MediaPlayer playSoundFromAssets(string filePath)
        {
            MediaPlayer player = new MediaPlayer();
            try
            {
                // With the context of the process, so that the phone also rings with no activity.
                var assetDescriptor = appContext().Assets!.OpenFd(filePath);
                player.SetDataSource(assetDescriptor.FileDescriptor, assetDescriptor.StartOffset, assetDescriptor.Length);
                assetDescriptor.Close();
                player.Prepare();
            }
            catch (Exception e)
            {
                Logging.error("Error playing sound: " + e);
            }
            return player;
        }

        /* What was asked of the system bars last (setEdgeToEdge). The debug overlay of the home page shows it (developer mode). */
        public static string lastBarState = "";

        /* The background of a view as a short text, for the log line of the lock (SpixiContentPage writes it with SLockDiag): describeBarSurfaces
         * reports the bar colours that are set and the views behind them. It only reads. */
        private static string describeBg(Android.Views.View? v)
        {
            try
            {
                if (v == null) return "null";
                var d = v.Background;
                if (d == null) return v.Class.SimpleName + ":noBg";
                if (d is Android.Graphics.Drawables.ColorDrawable cd)
                {
                    return v.Class.SimpleName + ":#" + (cd.Color.ToArgb() & 0xFFFFFF).ToString("x6");
                }
                return v.Class.SimpleName + ":" + d.Class.SimpleName;
            }
            catch (Exception) { return "err"; }
        }

        public static string describeBarSurfaces()
        {
            try
            {
                var act = MainActivity.Instance;
                if (act == null) return "no-activity";
                var win = act.Window;
                if (win == null) return "no-window";

                var decor = win.DecorView;
                var content = act.FindViewById(Android.Resource.Id.Content) as Android.Views.ViewGroup;

                string top = "none";
                if (decor is Android.Views.ViewGroup dg && dg.ChildCount > 0)
                {
                    top = describeBg(dg.GetChildAt(dg.ChildCount - 1));
                }
                string contentTop = "none";
                int contentPadTop = -1;
                if (content != null)
                {
                    contentPadTop = content.PaddingTop;
                    if (content.ChildCount > 0)
                    {
                        contentTop = describeBg(content.GetChildAt(content.ChildCount - 1));
                    }
                }

                return "statusBarColor=#" + (win.StatusBarColor & 0xFFFFFF).ToString("x6")
                    + " navBarColor=#" + (win.NavigationBarColor & 0xFFFFFF).ToString("x6")
                    + " decor=" + describeBg(decor)
                    + " decorTopChild=" + top
                    + " content=" + describeBg(content)
                    + " contentPadTop=" + contentPadTop
                    + " contentTopChild=" + contentTop;
            }
            catch (Exception e)
            {
                return "probe-failed: " + e.Message;
            }
        }

        /* Paints what lies behind the transparent system bars and picks the tone of their icons. Two colours, because the two bars lie over different
         * surfaces:
         *   surfaceColor — the bottom of the window: the background of the root view and of the window, and the tone of the navigation buttons. None
         *                  = the screen colour of the theme. The start and the lock page are dark in both themes and give their own.
         *   topColor     — what the page paints under the STATUS bar: only the tone of the icons there. None = surfaceColor. On the wallet tab the
         *                  top is the coloured header and the bottom is the usual surface: one colour for both would be wrong for one of them. */
        public static void setEdgeToEdge(string surfaceColor = null, string topColor = null)
        {
            var activity = MainActivity.Instance;
            if (activity == null)
            {
                return;   // no activity yet: its own OnCreate paints the bars
            }
            string colorString = string.IsNullOrEmpty(surfaceColor) ? ThemeManager.getSurfaceColorString() : surfaceColor;
            string topColorString = string.IsNullOrEmpty(topColor) ? colorString : topColor;

            Android.Graphics.Color bgColor;
            try
            {
                bgColor = Android.Graphics.Color.ParseColor(colorString);
            }
            catch (Exception)
            {
                // a colour that cannot be read: the one of the theme
                bgColor = Android.Graphics.Color.ParseColor(ThemeManager.getSurfaceColorString());
            }

            // Get the root content view that MAUI uses
            var rootView = activity.FindViewById(Android.Resource.Id.Content);

            if (rootView != null)
            {
                // The background behind all pages: surfaceColor, or the colour of the theme for a screen (getSurfaceColorString), not the blue of the
                // start.
                rootView.SetBackgroundColor(bgColor);
            }

            /* The window too: its background in the theme is the picture of the start (`@layout/splash_screen`). A modal page of MAUI, such as the
             * lock of a pause, lies above the root view, and the window must not show the old picture there. The splash itself is not changed: the
             * system has drawn it before. */
            var window0 = activity.Window;
            if (window0 != null)
            {
                try
                {
                    window0.SetBackgroundDrawable(new Android.Graphics.Drawables.ColorDrawable(bgColor));
                }
                catch (Exception ex)
                {
                    // Only a colour: the rest goes on.
                    Logging.warn("setEdgeToEdge: window background not applied: " + ex.Message);
                }
            }

            // The tone of the bar icons: dark icons on a light surface. Decided from the brightness of the colour that is painted, not from the name
            // of the theme: a page can be dark in the light theme. The weights are those of Rec. 601. Here and nowhere else, so that the colour and
            // the icons change together.
            var window = activity.Window;
            if (window != null)
            {
                var controller = AndroidX.Core.View.WindowCompat.GetInsetsController(window, window.DecorView);
                if (controller != null)
                {
                    Android.Graphics.Color topBgColor;
                    try
                    {
                        topBgColor = Android.Graphics.Color.ParseColor(topColorString);
                    }
                    catch (Exception)
                    {
                        topBgColor = bgColor;
                    }
                    double luma = (0.299 * bgColor.R + 0.587 * bgColor.G + 0.114 * bgColor.B) / 255.0;
                    double topLuma = (0.299 * topBgColor.R + 0.587 * topBgColor.G + 0.114 * topBgColor.B) / 255.0;
                    // The status bar reads the top colour, the navigation bar the bottom one.
                    controller.AppearanceLightStatusBars = topLuma > 0.5;
                    controller.AppearanceLightNavigationBars = luma > 0.5;
                    // "dark" = dark icons were asked for: the surface under them is light.
                    lastBarState = "top=" + topColorString + "/" + (topLuma > 0.5 ? "dark" : "light")
                        + " bottom=" + colorString + "/" + (luma > 0.5 ? "dark" : "light");
                }
            }
        }
    }

}
