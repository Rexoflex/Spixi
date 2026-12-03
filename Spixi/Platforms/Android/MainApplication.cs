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

	/* ★ AND-7 (#401) BOOTSTRAP. The very first document is generated before
	 * MainActivity's insets listener has ever fired: MauiApplication.OnCreate builds
	 * the MAUI app, whose App constructor sets MainPage, whose page constructor calls
	 * loadPage → generatePage → *SL{} substitution. If the AndroidInsetTop carrier is
	 * missing at that moment the first screen paints its topbar hard against the top
	 * edge, under the clock — the exact defect this batch removes elsewhere.
	 *
	 * So register an ESTIMATE here, before base.OnCreate() builds anything, from the
	 * platform's own status_bar_height dimension. It needs only a Context, it is
	 * available this early, and it is replaced by the authoritative WindowInsets value
	 * as soon as the first layout pass runs. A device where the resource is missing
	 * falls through to 0, which is exactly today's behaviour for that first frame.
	 *
	 * Fenced: a throw here would take the whole app down before it started. */
	public override void OnCreate()
	{
		SPIXI.P1Perf.cold(SPIXI.ColdMark.AppIn);   // ★ coldstart1 (#1680)
		/* ★ F5-2 (#555) — CRASH DIAGNOSTIC. Removing a bot group killed the app on
		 * Android and ixian.log holds NOTHING (aftercrash.txt starts after the
		 * restart). The AppDomain hook in App.xaml.cs sees only .NET exceptions.
		 * This hook fires for exceptions unhandled on a thread WITH managed
		 * frames, about to cross back to Java — a wider net than the AppDomain
		 * hook — and it FLUSHES before the process dies, so the next log names
		 * the stack. Honest limits (loop A-7): a pure Java-side throw with no
		 * managed frame goes to Java's DefaultUncaughtExceptionHandler, not
		 * here; a pure native crash (SIGSEGV) reaches no managed hook at all.
		 * Both cases still need `adb logcat -d` (the handoff says so).
		 * Registered first, before base.OnCreate, so it is alive for the whole
		 * process life. Fenced: the diagnostic must not stop the boot. */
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
				MainActivity.publishTopInset((Resources?.GetDimensionPixelSize(id) ?? 0) / density, false);   // boot estimate: carrier only, no document is live yet (#924)
			}
			/* ★ AND-45 (Session Y): the same estimate for the BOTTOM. `navigation_bar_height` is
			 * the 3-BUTTON bar (48dp on AOSP) and most ROMs report it under gesture navigation
			 * too, where the real inset is the ~24dp `navigation_bar_gesture_height` — so the
			 * interaction mode (`config_navBarInteractionMode`, 2 = gesture, API 29+) picks the
			 * dimen; the listener's authoritative value replaces either at the first layout
			 * pass (re-pushed on page load). The first document then does not settle by one
			 * bar height after its first paint (the #46 loop on this batch). No estimate → the
			 * first frame of the first document sits under the bar by that height. */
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

		SPIXI.P1Perf.cold(SPIXI.ColdMark.BaseIn);   // ★ coldstart1 (#1680)
		base.OnCreate();
		SPIXI.P1Perf.cold(SPIXI.ColdMark.BaseOut);   // ★ coldstart1 (#1680)

		/* ★★ #493 (#483) — THE POINT OF THIS WHOLE LANE, and it is three lines.
		 *
		 * Register the OneSignal handlers HERE, in the Application, rather than inside
		 * `Node.start()` where they used to live. Android runs Application.OnCreate before
		 * ANY component in the process — receiver, service or activity — so a push that
		 * wakes a killed Spixi now meets a live `WillDisplay` handler instead of arriving
		 * ~4 seconds before one exists. The closed-app log dates that gap exactly:
		 * `19:14:23.73 Starting Spixi` → `19:14:27.66 Node started`.
		 *
		 * ⚠ AFTER base.OnCreate(), not before. Two reasons, both deliberate: MAUI Essentials
		 * `Preferences` (which the mute gate reads) wants the MAUI app built, and a OneSignal
		 * fault must not be able to stop the app from being built at all. It is still far
		 * earlier than any push can be delivered, because the whole of OnCreate precedes
		 * every component in the process.
		 *
		 * ⚠ Fenced like the inset estimate above: registerEarly() already swallows its own
		 * exceptions and leaves its flag false so the node-start path retries, but a throw
		 * escaping OnCreate would take the app down before it started, and lifecycle
		 * ordering is the class that produced #442, #454 and #460.
		 */
		try
		{
			SPushService.registerEarly();
		}
		catch (Exception)
		{
			// The belt in SPushService.initialize() re-tries at node start.
		}
		SPIXI.P1Perf.cold(SPIXI.ColdMark.AppOut);   // ★ coldstart1 (#1680)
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
