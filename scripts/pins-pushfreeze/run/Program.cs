// One way per process: SPushService keeps its state in statics. The thread of Main plays the main thread; a node start runs on a second thread under a lock.
using System.Diagnostics;
using Spixi;
static class Program
{
    static readonly object startLock = new();
    static readonly Thread main;
    static Program() { main = Thread.CurrentThread; }   // a static constructor runs before Main, on its thread
    static void say(string k, object v) => Console.WriteLine("RESULT " + k + "=" + v);
    static long timed(Action a) { var w = Stopwatch.StartNew(); a(); return w.ElapsedMilliseconds; }
    static void nodeStart() { lock (startLock) { SPushService.initialize(); SPushService.setTag("addr"); } }
    static bool until(Func<bool> f, int ms = 8000) { var w = Stopwatch.StartNew(); while (!f()) { if (w.ElapsedMilliseconds > ms) return false; Thread.Sleep(5); } return true; }
    static bool has(string s) => Native.calls.Any(c => c.what == s);
    static string order() => string.Join(",", Native.calls.Select(c => c.what));
    static int logged(string s) => IXICore.Meta.Logging.lines.Count(l => l.Contains(s));
    static readonly string[] early = { "LogLevel", "AlertLevel", "ConsentRequired=True" };

    static int Main(string[] a)
    {
        var dead = new Thread(() => { Thread.Sleep(20000); say("frozen", true); Environment.Exit(3); }) { IsBackground = true }; dead.Start();   // the caller stood still
        if (a[0] == "account") return Account.run(a);
        File.WriteAllText(Path.Combine(Disk.dir, "wallet.ixi"), ""); SPIXI.Meta.SNotificationPrefs.setContactMuted("muted", true);
        bool lockOff = a.Length > 1;   // the app lock is off: the App starts the node on a thread of the pool, inside base.OnCreate, at about the time of registerEarly
        if (lockOff) new Thread(nodeStart).Start();
        long app = timed(SPushService.registerEarly);
        switch (a[0])
        {
            case "never":   // the native start never ends
            {
                var node = new Thread(nodeStart); long start = timed(() => { node.Start(); node.Join(); });
                long ticks = timed(() => { for (int i = 0; i < 200; i++) SPushService.clearNotifications(0); });
                long lck = timed(() => { lock (startLock) { } });
                // a push to a killed app: Android's receiver starts the native SDK, which makes the extension and calls it
                var p = new Push("n1", "sender"); var ext = new Thread(() => new SpixiNotificationServiceExtension().OnNotificationReceived(p)); long push = timed(() => { ext.Start(); ext.Join(); });
                until(() => logged("has not come back") > 0);
                Thread.Sleep(300);
                say("app", app); say("start", start); say("ticks", ticks); say("lock", lck); say("push", push); say("row", Shade.rows.Count); say("discarded", p.discarded);
                say("byMain", string.Join(",", Native.calls.Where(c => c.by == main).Select(c => c.what))); say("late", logged("has not come back")); say("order", order());
                return 0;
            }
            case "noscreen":   // Android starts the process for a job or a push: the Application runs, no page, and the line gives no answer
            {
                Thread.Sleep(500);
                var p = new Push("n7", "sender"); var ext = new Thread(() => new SpixiNotificationServiceExtension().OnNotificationReceived(p)); long push = timed(() => { ext.Start(); ext.Join(); });
                say("app", app); say("push", push); say("row", Shade.rows.Count); say("before", order());
                Native.started.Set(); until(() => has(lockOff ? "AddTag ixi=addr" : "Paused=True")); Thread.Sleep(200);
                say("order", order()); say("byMain", string.Join(",", Native.calls.Where(c => c.by == main).Select(c => c.what)));
                return 0;
            }
            case "busy":   // the start is long done, then the line dies and the SDK's own web requests hold both threads of its pool
            {
                Native.started.Set(); nodeStart(); until(() => has("AddTag ixi=addr")); Thread.Sleep(100); int before = Native.calls.Count; Native.poolFree.Reset();
                long ticks = timed(() => { for (int i = 0; i < 200; i++) SPushService.clearNotifications(0); });
                var node = new Thread(nodeStart); long start = timed(() => { node.Start(); node.Join(); });
                var p = new Push("n8", "sender"); var ext = new Thread(() => new SpixiNotificationServiceExtension().OnNotificationReceived(p)); long push = timed(() => { ext.Start(); ext.Join(); });
                var q = new Push("n9", "sender"); Native.display!.OnWillDisplay(q); Thread.Sleep(200); int held = Native.calls.Skip(before).Count(c => !c.what.StartsWith("Consent"));
                Native.poolFree.Set(); until(() => Native.calls.Count(c => c.what == "AddTag ixi=addr") == 2); Thread.Sleep(100);
                say("ticks", ticks); say("start", start); say("push", push); say("rows", Shade.rows.Count); say("held", held); say("order", string.Join(",", Native.calls.Skip(before).Select(c => c.what)));
                say("byMain", string.Join(",", Native.calls.Where(c => c.by == main).Select(c => c.what)));
                return 0;
            }
            case "answers":   // it ends after 1.5 s, while the home page ticks
            {
                nodeStart(); for (int i = 0; i < 15; i++) { SPushService.clearNotifications(0); Thread.Sleep(100); }
                Native.started.Set(); until(() => has("ClearAllNotifications")); Thread.Sleep(200);
                say("order", order()); say("threads", Native.calls.Where(c => !early.Contains(c.what)).Select(c => c.by).Distinct().Count()); say("byMain", string.Join(",", Native.calls.Where(c => c.by == main).Select(c => c.what).Distinct()));
                say("listeners", Native.displays + "/" + Native.clicks);
                var shown = new Push("n2", "sender"); Native.display!.OnWillDisplay(shown); var muted = new Push("n3", "muted"); Native.display.OnWillDisplay(muted); var raw = new Push("n4", null); Native.display.OnWillDisplay(raw);
                Native.click!.OnClick(new Push("n5", "sender"));
                say("display", shown.prevented + "/" + muted.prevented + "/" + raw.prevented); say("rows", Shade.rows.Count); say("opened", Shade.opened);
                return 0;
            }
            case "retry":   // the native start fails one time
            {
                return retry();
            }
            case "switch":   // the Settings switch (its release switch On): Off, then On, while the start still waits; then the phone comes online
            {
                SPIXI.PushRowFlags.On = true; nodeStart(); SPIXI.Meta.SNotificationPrefs.pushProviderEnabled = false; long off = timed(SPushService.applyPushProviderPreference);
                Native.started.Set(); until(() => has("OptOut")); int before = Native.calls.Count;
                SPIXI.Meta.SNotificationPrefs.pushProviderEnabled = true; long on = timed(SPushService.applyPushProviderPreference); until(() => has("OptIn"));
                Native.started.Reset(); long hook = timed(Microsoft.Maui.Networking.Connectivity.Current.change);
                say("taps", Math.Max(Math.Max(off, on), hook)); say("order", string.Join(",", Native.calls.Where(c => c.what.StartsWith("Consent") || c.what.StartsWith("Opt")).Select(c => c.what)));
                say("byMain", string.Join(",", Native.calls.Where(c => c.by == main).Select(c => c.what).Distinct()));
                return 0;
            }
        }
        return 2;
    }

    static int retry()
    {
        until(() => logged("registerEarly failed") > 0);
        Native.started.Set(); nodeStart(); until(() => has("AddTag ixi=addr")); Thread.Sleep(100);
        say("order", order()); say("listeners", Native.displays + "/" + Native.clicks);
        var p = new Push("n6", "sender"); Native.display!.OnWillDisplay(p); say("rows", Shade.rows.Count);
        return 0;
    }
    [System.Runtime.CompilerServices.ModuleInitializer] internal static void first() { if (Environment.GetCommandLineArgs().Contains("retry")) Native.failStart = true; }
}
