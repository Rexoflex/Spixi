/* MemoryFlags.MemCollect (Android): one full collection off the UI thread when the app goes to the background — about
 * MemCollectRules.WaitMs after OnPause, or in the trim hook after its drops (BACKGROUND and above); at most once per
 * background entry (MemCollectGate).
 * MAUI-bound: the Android build compiles it; a source pin of the smoke holds its shape (a-collect). */
#if ANDROID
using System;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI;

internal static class BackgroundMemory
{
    private static readonly MemCollectGate gate = new MemCollectGate();
    private static readonly object waitLock = new object();
    private static CancellationTokenSource? wait = null;   // the newest entry's pending wait (under waitLock)

    /** MauiProgram's android.OnPause, its last statement (main thread). Switch OFF: nothing at all. */
    internal static void onPause()
    {
        if (!MemoryFlags.MemCollect) return;
        try
        {
            long e = gate.pause();
            CancellationTokenSource cts = new CancellationTokenSource();
            swap(cts)?.Cancel();
            Task.Delay(MemCollectRules.WaitMs, cts.Token).ContinueWith(_ => collect(e), CancellationToken.None, TaskContinuationOptions.OnlyOnRanToCompletion, TaskScheduler.Default);
        }
        catch (Exception) { }
    }

    /** MauiProgram's android.OnResume, its first statement (main thread): in front again, the pending wait cancelled. */
    internal static void onResume()
    {
        try { gate.resume(); swap(null)?.Cancel(); } catch (Exception) { }
    }

    /** The pending wait becomes `next`; returns the one it replaces. */
    private static CancellationTokenSource? swap(CancellationTokenSource? next) { lock (waitLock) { CancellationTokenSource? old = wait; wait = next; return old; } }

    /** MainApplication.OnTrimMemory after the hidden-WebView drop (main thread, TrimHook ON): the caches that refill on
     *  demand, then the collection of the current entry on the thread pool at BACKGROUND and above. */
    internal static void afterTrim(int level)
    {
        try { SpixiContentPage.cacheTrim(level); } catch (Exception) { }
        try
        {
            if (MemCollectRules.trimMayCollect(MemoryFlags.MemCollect, level)) Task.Run(() => collect(gate.current));
        }
        catch (Exception) { }
    }

    /** Thread pool: the full collection of `entry` when the gate gives it (once per entry, only in the background). Never
     *  during a call: the entry is not taken, so a later trim of it may still collect; a throw of the check skips it too. */
    private static void collect(long entry)
    {
        try
        {
            if (VoIP.VoIPManager.isInitiated()) return;
            if (!gate.take(entry)) return;
            GC.Collect();
            GC.WaitForPendingFinalizers();
            GC.Collect();
        }
        catch (Exception) { }
    }
}
#endif
