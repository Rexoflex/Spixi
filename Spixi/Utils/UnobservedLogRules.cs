/* The log rule of the unobserved task exception handler (App.TaskSchedulerOnUnobservedTaskException) — the PURE half: no
 * MAUI, no Core type, so the harness runs it (scripts/csh/UnobservedLogTests.cs). Its switch is UnobservedFlags.RateLimit
 * (SpixiFlags.cs), the `on` argument.
 * OFF = the old path: every call logs the full text, then flushes the log (error, then flush), in that order.
 * ON: no call flushes, so the handler never waits for the log thread's write to disk. A call outside an open window logs the
 * full text and opens a window of WindowMs (10 s) at its clock value; a call inside the window is only counted, and its text
 * is not built. The first call after a window first writes ONE count line for the window that ended (fixed words and the
 * number: no exception text, no address), when the count is above 0, then its own full entry. No timer and no thread: an
 * idle app gains no wake-up, so a count that no later call follows is not written.
 * The clock is the caller's Environment.TickCount64 (milliseconds, monotonic: a sleep or a clock change cannot turn it back;
 * on Android, iOS and Mac it counts awake time only, so a window can span a device sleep — that only counts more, it never
 * writes more); a value below the window start opens a new window. Any thread may call: the window state is read and
 * written under one lock, and the delegates run outside it. The caller's try / catch keeps the handler from throwing. */
namespace SPIXI;

public sealed class UnobservedLogRules
{
    public const long WindowMs = 10000;
    public static readonly UnobservedLogRules Shared = new UnobservedLogRules();
    private readonly object gate = new object(); private bool open; private long start; private int count;   // the window: open, its start (ms), the calls counted in it

    public void handle(bool on, long nowMs, System.Func<string> text, System.Action<string> error, System.Action flush)
    {
        if (!on) { error(text()); flush(); return; }
        int ended;
        lock (gate) { if (open && nowMs >= start && nowMs - start < WindowMs) { count++; return; } ended = count; open = true; start = nowMs; count = 0; }
        if (ended > 0) error(countLine(ended));
        error(text());
    }

    /** The count line: fixed words and the number only. */
    public static string countLine(int n) => "Unobserved task exceptions: " + n + " more in the same window, not logged in full";
}
