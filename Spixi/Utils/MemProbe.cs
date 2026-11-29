/* MemProbe — DEV-ONLY: the memory readings of the adb script (scripts/device/adb-walk.ps1). The script sends the string
 * extra `memtag` (one of the six fixed tags, optional `gc` = 1) to the running app; OnNewIntent hands the intent here and
 * the app logs ONE line
 * `[P1] mem tag=… up=… gc0=… gc1=… heapkb=… allockb=… commitkb=… fragkb=… wv=… jheapkb=…` (fixed words and integers only).
 * The activity is exported, so any app on the phone can send this intent to a dev build: only a tag from the fixed list is
 * accepted, the line carries the LIST's literal (never the intent's string), and the handler does nothing else than the
 * line, a forced collection at most once per 5 s, and one 60 s tick timer per process. Every read and every callback is
 * caught whole and does nothing. A store build compiles none of this file (SPIXI_DEV_COEXIST is never set there).
 * The pure half (the tags, the gate, the body, emit) runs in the C# harness (scripts/csh/MemProbeTests.cs); the Android
 * half compiles only in the Android build. */
#if SPIXI_DEV_COEXIST
using System;

namespace SPIXI;

internal static class MemProbe
{
    private static readonly string[] Tags = { "s0", "s1", "s2", "s3", "s4", "s5" };
    private static long lastGcMs = long.MinValue;   // long.MinValue = no forced collection yet

    /** The list's own literal when `s` is one of the tags (ordinal, the whole string); anything else → null. */
    internal static string? tagOf(string? s) => Array.Find(Tags, t => string.Equals(t, s, StringComparison.Ordinal));

    /** True when no forced collection passed the gate in the last 5 s of the monotonic clock `nowMs` (the first call
     *  passes); a clock that goes back is refused. `last` is the gate's state (emit passes its static one); a lost race
     *  of the compare-exchange is refused, so two threads never both pass. */
    internal static bool gcGate(ref long last, long nowMs)
    {
        long seen = System.Threading.Interlocked.Read(ref last);
        return (seen == long.MinValue || nowMs - seen >= 5000) && System.Threading.Interlocked.CompareExchange(ref last, nowMs, seen) == seen;
    }

    /** The I1 body: the 11 tokens in the fixed order, invariant digits. A GC number is never below 0; a value of the
     *  caller below 0 is -1 (not read). On Mono (the Android runtime) GetGCMemoryInfo may report 0 for a field its GC
     *  does not track. */
    internal static string body(string tag, long up, long wv, long jheapkb, GCMemoryInfo m) => "mem tag=" + tag + " up=" + n(up)
        + " gc0=" + n(GC.CollectionCount(0), 0) + " gc1=" + n(GC.CollectionCount(1), 0) + " heapkb=" + n(GC.GetTotalMemory(false) / 1024, 0) + " allockb=" + n(GC.GetTotalAllocatedBytes(false) / 1024, 0)
        + " commitkb=" + n(m.TotalCommittedBytes / 1024, 0) + " fragkb=" + n(m.FragmentedBytes / 1024, 0) + " wv=" + n(wv) + " jheapkb=" + n(jheapkb);

    private static string n(long v, long floor = -1) => Math.Max(floor, v).ToString(System.Globalization.CultureInfo.InvariantCulture);

    /** The forced collection when `gc` asks and the gate passes (never for a tick), then the line; only a listed tag or
     *  `tick` is logged, as the list's literal. Returns true when it collected. */
    internal static bool emit(string tag, bool gc, long wv, long up, long jheapkb)
    {
        string? t = tag == "tick" ? "tick" : tagOf(tag);
        bool collect = t != null && t != "tick" && gc && gcGate(ref lastGcMs, Environment.TickCount64);
        if (collect)
        {
            GC.Collect();
            GC.WaitForPendingFinalizers();
            GC.Collect();
        }
        if (t != null) P1Perf.line(body(t, up, wv, jheapkb, GC.GetGCMemoryInfo()));
        return collect;
    }
#if ANDROID
    private static int ticking = 0;
    private static System.Threading.Timer? tickTimer = null;   // held here: an unreferenced Timer can be collected

    /** OnNewIntent's dev hook (UI thread): an intent from Recents is ignored; `gc` is read only after a listed tag; the
     *  first accepted intent starts the 60 s tick (its callback counts on the UI thread, then logs `tag=tick`). */
    internal static void onIntent(global::Android.Content.Intent? intent)
    {
        try
        {
            string? tag = intent == null || (intent.Flags & global::Android.Content.ActivityFlags.LaunchedFromHistory) != 0 ? null : tagOf(intent.GetStringExtra("memtag"));
            if (tag == null) return;
            post(tag, intent!.GetStringExtra("gc") == "1", read(webViews));
            if (System.Threading.Interlocked.Exchange(ref ticking, 1) == 0) tickTimer = new System.Threading.Timer(_ => quiet(() => Microsoft.Maui.ApplicationModel.MainThread.BeginInvokeOnMainThread(() => post("tick", false, read(webViews)))), null, 60000, 60000);
        }
        catch (Exception) { }
    }

    /** `wv` was counted on the UI thread by the caller; the gated collection and the line run on a pool thread. */
    private static void post(string tag, bool gc, long wv) => quiet(() => System.Threading.Tasks.Task.Run(() => quiet(() => emit(tag, gc, wv, read(upSec), read(javaHeapKb)))));

    private static void quiet(Action a) => read(() => { a(); return 0; });

    private static long read(Func<long> f) { try { return f(); } catch (Exception) { return -1; } }

    private static long webViews() => global::Spixi.MainActivity.Instance?.Window?.DecorView is global::Android.Views.View d ? count(d) : -1;

    /** The WebViews in the window tree under `v`; a WebView is counted and not walked into (it is itself a ViewGroup). */
    private static long count(global::Android.Views.View? v) => v is global::Android.Webkit.WebView ? 1 : v is global::Android.Views.ViewGroup g ? System.Linq.Enumerable.Sum(System.Linq.Enumerable.Range(0, g.ChildCount), i => count(g.GetChildAt(i))) : 0;

    // Process.StartElapsedRealtime is API 24 (the app's floor is 23).
    private static long upSec() => OperatingSystem.IsAndroidVersionAtLeast(24) ? (global::Android.OS.SystemClock.ElapsedRealtime() - global::Android.OS.Process.StartElapsedRealtime) / 1000 : -1;

    private static long javaHeapKb() => global::Java.Lang.Runtime.GetRuntime() is global::Java.Lang.Runtime r ? (r.TotalMemory() - r.FreeMemory()) / 1024 : -1;
#endif
}
#endif
