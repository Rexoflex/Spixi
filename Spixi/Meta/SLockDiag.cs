using IXICore.Meta;
using System;
using System.Diagnostics;

namespace SPIXI.Meta
{
    /// <summary>
    /// LOCK INSTRUMENTATION: it measures and changes no lock behaviour. In a dev build every public method marks a
    /// phase in the log (bar repaints only when they bear on a lock) and returns; in a store build every method body
    /// is empty. Every line has the tag `[LOCKDIAG]`, so one search finds the whole story of a lock cycle (the Dev
    /// screen shows `ixian.log` and can share it).
    ///
    /// What the lines say:
    ///   · the prompt on RESUME: the four gates (uiReady · pageVisible · authAttempted · authDeferred) are printed on
    ///     every entry to maybeAuthenticate together with the branch taken, and the resume path prints whether
    ///     `onForegroundReturned()` was reached at all;
    ///   · the time of each phase: relative milliseconds from the pause onward (a long gap between `push-requested`
    ///     and `webview-onload`, or after `presented`, shows where a blank frame comes from);
    ///   · the status bar: `repaintSystemBars` reports every call and the colours it resolved, and `barsNotRepainted`
    ///     records that the pause path made no such call.
    ///
    /// Light on allocations and exception-proof on purpose: it sits on the pause path, which is time-critical, and a
    /// diagnostic that can throw into OnPause would be worse than what it measures.
    /// </summary>
    public static class SLockDiag
    {
#if SPIXI_DEV_COEXIST
        private const string TAG = "[LOCKDIAG]";
        private static readonly Stopwatch clock = new Stopwatch();
        private static readonly object sync = new object();
        private static string cycle = "";
#endif

        /// <summary>Begin a new lock cycle and reset the relative clock. Called from the
        /// pause hook and from the resume path.</summary>
        public static void startCycle(string reason)
        {
#if SPIXI_DEV_COEXIST
            try
            {
                lock (sync)
                {
                    cycle = reason ?? "";
                    clock.Restart();
                }
                Logging.info(TAG + " ===== cycle start: " + reason + " =====");
            }
            catch (Exception) { }   // a diagnostic must never throw into its caller (the pause path is time-critical)
#endif
        }

        /// <summary>Stamp a phase with the milliseconds since the cycle started.</summary>
        public static void mark(string phase, string detail = "")
        {
#if SPIXI_DEV_COEXIST
            try
            {
                long ms;
                string c;
                lock (sync)
                {
                    /* A mark on a clock that was never started: only the Android pause path calls startCycle, but marks also
                     * come at launch. So a clock that is not running STARTS here, under a name that says that the cycle was
                     * inferred and not declared. */
                    if (!clock.IsRunning)
                    {
                        clock.Restart();
                        cycle = string.IsNullOrEmpty(cycle) ? "auto" : cycle;
                    }
                    ms = clock.ElapsedMilliseconds;
                    c = cycle;
                }
                Logging.info(TAG + " +" + ms + "ms [" + c + "] " + phase
                    + (string.IsNullOrEmpty(detail) ? "" : " · " + detail));
            }
            catch (Exception) { }   // a diagnostic must never throw into its caller (the pause path is time-critical)
#endif
        }

        /// <summary>
        /// The four gates and the branch, printed together: for every call, whether the prompt was skipped and which
        /// gate did it.
        /// </summary>
        public static void authGates(string where, bool uiReady, bool pageVisible,
            bool authAttempted, bool authDeferred, string branch)
        {
#if SPIXI_DEV_COEXIST
            mark("auth/" + where,
                "uiReady=" + uiReady
                + " pageVisible=" + pageVisible
                + " authAttempted=" + authAttempted
                + " authDeferred=" + authDeferred
                + " → " + branch);
#endif
        }

        /// <summary>A system-bar repaint actually happened, and with what.</summary>
        public static void barsRepainted(string pageKind, string bottom, string top)
        {
#if SPIXI_DEV_COEXIST
            /* This fires on EVERY repaint (every home tab switch, every theme sweep, every settings visit). So bar
             * events are reported only when they can bear on a lock: a lock page, or a cycle that a pause declared. */
            if (!isLockRelated(pageKind))
            {
                return;
            }
            mark("bars/repaint", pageKind + " bottom=" + bottom + " top=" + top);
#endif
        }

#if SPIXI_DEV_COEXIST
        private static bool isLockRelated(string pageKind)
        {
            if (!string.IsNullOrEmpty(pageKind) && pageKind.IndexOf("Lock", StringComparison.OrdinalIgnoreCase) >= 0)
            {
                return true;
            }
            lock (sync)
            {
                // A pause cycle is running: everything painted during it is evidence.
                return clock.IsRunning && cycle == "pause";
            }
        }
#endif

        /// <summary>A point where the bars were NOT repainted, and the code path
        /// that skipped it. The pause-presented lock is the suspect.</summary>
        public static void barsNotRepainted(string where)
        {
#if SPIXI_DEV_COEXIST
            mark("bars/skip", where);
#endif
        }
    }
}
