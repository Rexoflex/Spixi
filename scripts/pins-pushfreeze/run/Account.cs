// The ways of an account (scripts/pins-pushfix/account-run.mjs): one process runs its steps in their order, the next process goes on with the same --disk.
// The server of the stand-in keeps the tag and "enabled" of this phone. `send:X` = somebody writes to the account X: the push comes only when the server has X
// as the tag of this phone and the phone is on; `late:X` = a push that was under way already.
using Spixi;
using SPIXI.Meta;
static class Account
{
    static readonly object startLock = new(); static int n;
    static void node(string addr) { var t = new Thread(() => { lock (startLock) { SPushService.initialize(); SPushService.setTag(addr); } }); t.Start(); t.Join(); }
    static string file => Path.Combine(Disk.dir, "wallet.ixi");
    static void say(string k, object v) => Console.WriteLine("RESULT " + k + "=" + v);
    static void open(string addr) { SNotificationPrefs.accountDeleted = false; IXICore.IxianHandler.wallets.Add(addr); node(addr); }   // as Node.loadWallet / generateWallet, then Node.start
    static string push(string? fa)
    {
        int rows = Shade.rows.Count; var p = new Push("p" + Environment.ProcessId + "-" + n++, fa == "wordless" ? null : fa) { Body = fa == "wordless" ? "" : "New Message" }; new SpixiNotificationServiceExtension().OnNotificationReceived(p);
        return !p.discarded ? "sdk-row" : Shade.rows.Count > rows ? "shown" : "hidden";
    }
    public static int run(string[] a)
    {
        Native.started.Set(); int i = 1; if (a[1] == "--disk") { Disk.dir = a[2]; i = 3; }
        for (; i < a.Length; i++)
        {
            var s = a[i].Split(':');
            switch (s[0])
            {
                case "app": SPushService.registerEarly(); break;
                case "create": File.WriteAllText(file, ""); open(s[1]); break;
                case "open": open(s[1]); break;
                case "node": node(s[1]); break;
                case "wipe": File.Delete(file); IXICore.IxianHandler.wallets.Clear(); Microsoft.Maui.Storage.Preferences.Default.Clear(); var w = System.Diagnostics.Stopwatch.StartNew(); if (s.Length > 1) break; /* wipe:half = the process ends before the last step */ SPushService.forgetAccount(); say("wipeMs", w.ElapsedMilliseconds < 500 ? "quick" : w.ElapsedMilliseconds); break;
                case "line": Native.line = s[1] == "on"; break;
                case "wait": Thread.Sleep(int.Parse(s[1])); break;
                case "grant": Native.permission(s[1] == "yes"); break;
                case "answer": Phone.says = s[1] == "yes"; break;
                case "focus": Phone.focus = s[1] == "yes"; break;
                case "broken": Microsoft.Maui.Storage.Preferences.broken = s[1] == "yes"; break;
                case "row": Shade.rows.Enqueue(7); break;
                case "page": Native.pages!.OnDidDisplay(new Shown()); break;
                case "late": say(a[i], push(s[1] == "none" ? null : s[1])); break;
                case "send": say(a[i], Native.server("tag") == s[1] && Native.server("enabled") == "yes" ? push("friend") : "not sent"); break;
                case "end": Environment.Exit(0); break;   // the process dies here
                case "say":
                    say(s[1] + "Server", Native.server("tag") + "/" + Native.server("enabled")); say(s[1] + "Consent", Native.given); say(s[1] + "Started", Native.asked); say(s[1] + "Rows", Shade.rows.Count); say(s[1] + "Asked", Phone.asked);
                    say(s[1] + "Marks", SNotificationPrefs.accountDeleted + "/" + SNotificationPrefs.pushSignedOff + "/" + SNotificationPrefs.pushSignOffOpen); say(s[1] + "Screen", Native.calls.Count(c => c.what == "SDK-SCREEN")); say(s[1] + "Sent", Native.server("sent"));
                    say(s[1] + "Calls", string.Join(",", Native.calls.Select(c => c.what).Where(c => c.StartsWith("Opt") || c.Contains("Tag") || c.StartsWith("ConsentGiven") || c.StartsWith("Paused")))); say(s[1] + "Log", IXICore.Meta.Logging.lines.Count(l => l.Contains("failed"))); say(s[1] + "Text", string.Join("|", Shade.texts.Distinct()));
                    break;
                default: throw new Exception("no such step " + a[i]);
            }
        }
        Environment.Exit(0); return 0;
    }
    class Shown : Com.OneSignal.Android.InAppMessages.IInAppMessageDidDisplayEvent, Com.OneSignal.Android.InAppMessages.IInAppMessage { public Com.OneSignal.Android.InAppMessages.IInAppMessage Message => this; public string MessageId => "m"; }
}
