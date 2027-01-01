using Android.App;
using Android.OS;
using Android.Runtime;
using IXICore;
using Microsoft.Maui;
using Microsoft.Maui.Hosting;
using System;

namespace Spixi;

[Application]
public class MainApplication : MauiApplication
{
	public MainApplication(IntPtr handle, JniHandleOwnership ownership)
		: base(handle, ownership)
	{
        DeviceStorage.PlatformGetAvailableDiskSpace = (path) =>
        {
            var stat = new StatFs(path);
            return Math.Max(stat.AvailableBytes, 0);
        };
    }

	/* An ESTIMATE of the top and the bottom inset stands here, before base.OnCreate. That call makes the MAUI app and with it the first document, and
	 * the insets listener of MainActivity has not run then: without a value the first frame would lie under the system bars. It comes from the sizes
	 * that the platform gives (`status_bar_height`, `navigation_bar_height`); the listener gives the real value at the first layout. Nothing in this
	 * method may throw: an exception here ends the app before it has started. */
	public override void OnCreate()
	{
		SPIXI.P1Perf.cold(SPIXI.ColdMark.AppIn);
		/* Writes an exception that nobody handled on a thread with .NET code, before it goes back to Java, and flushes the log before the process ends. It
		 * sees more than the AppDomain hook in App.xaml.cs. It does not see an exception of Java code alone or a crash of native code: those are only
		 * in the log of the system (`adb logcat -d`).
		 * It stands first, so that it is there for the whole life of the process. It must not stop the start. */
		try
		{
			AndroidEnvironment.UnhandledExceptionRaiser += (sender, args) =>
			{
				try
				{
					IXICore.Meta.Logging.error("[CRASHDIAG] Android unhandled exception: " + args.Exception);
					IXICore.Meta.Logging.flush();
				}
				catch (Exception) { }
			};
		}
		catch (Exception) { }

		try
		{
			int id = Resources?.GetIdentifier("status_bar_height", "dimen", "android") ?? 0;
			float density = Resources?.DisplayMetrics?.Density ?? 1f;
			if (density <= 0f) density = 1f;
			if (id > 0)
			{
				MainActivity.publishTopInset((Resources?.GetDimensionPixelSize(id) ?? 0) / density, false);   // for the first document only: none is live yet, so nothing is pushed
			}
			/* The same for the bottom. `navigation_bar_height` is the bar with three buttons, and most phones give that number also with gesture
			 * navigation, where the bar is lower: so the mode (`config_navBarInteractionMode`, 2 = gestures, from API 29) picks the size. */
			int mode = 0;
			int idMode = Resources?.GetIdentifier("config_navBarInteractionMode", "integer", "android") ?? 0;
			if (idMode > 0)
			{
				mode = Resources?.GetInteger(idMode) ?? 0;
			}
			int idB = mode == 2 ? (Resources?.GetIdentifier("navigation_bar_gesture_height", "dimen", "android") ?? 0) : 0;
			if (idB <= 0)
			{
				idB = Resources?.GetIdentifier("navigation_bar_height", "dimen", "android") ?? 0;
			}
			if (idB > 0)
			{
				MainActivity.publishBottomInset((Resources?.GetDimensionPixelSize(idB) ?? 0) / density, false);
			}
		}
		catch (Exception)
		{
			// no estimate is better than no app — the listener publishes the real value
		}

		SPIXI.P1Perf.cold(SPIXI.ColdMark.BaseIn);
		base.OnCreate();
		SPIXI.P1Perf.cold(SPIXI.ColdMark.BaseOut);

		/* registerEarly stands HERE and not at the start of the node: Android runs Application.OnCreate before each receiver, service and activity, so the
		 * consent gate of the push SDK is set before anything can start the SDK, and the handler of a tap is there. (A push for a closed app goes to
		 * SNotificationServiceExtension, not to these handlers.)
		 * ⚠ AFTER base.OnCreate: registerEarly reads the MAUI Preferences, which need the MAUI app, and a fault of the SDK must not stop the app from being
		 * made. registerEarly catches its own exceptions, and the start of the node calls it again. */
		try
		{
			SPushService.registerEarly();
		}
		catch (Exception)
		{
			// The belt in SPushService.initialize() re-tries at node start.
		}
		SPIXI.P1Perf.cold(SPIXI.ColdMark.AppOut);
	}

	/* ImgurlFlags.TrimHook: Android 14+ no longer delivers RUNNING_LOW / RUNNING_CRITICAL, so MauiProgram's lambda (kept as it
	 * is) never fires there; the hidden WebViews are freed on the levels it still delivers (TrimRules decides). base first:
	 * the MAUI lifecycle lambda runs as before. Main thread (ComponentCallbacks2). */
	public override void OnTrimMemory([GeneratedEnum] Android.Content.TrimMemory level)
	{
		base.OnTrimMemory(level);
		bool on = SPIXI.ImgurlFlags.TrimHook;
		if (!on) return;
		try { SPIXI.SpixiContentPage.lifeTrim((int)level, on); } catch (Exception) { }   // a failed drop keeps the views: the next trim or Node.onLowMemory tries again
		SPIXI.BackgroundMemory.afterTrim((int)level);   // MemoryFlags.MemCollect / CacheTrim; never throws
	}

	protected override MauiApp CreateMauiApp() => MauiProgram.CreateMauiApp();
}
