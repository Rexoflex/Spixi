using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading.Tasks;

#if SPIXI_DEV_COEXIST
const bool test = true;    // a test build: one line in the log, and a probe in the first page
#else
const bool test = false;   // a store build: neither
#endif
int red = 0;
int probes = 0;
const string html = "<html><head><title>x</title></head><body></body></html>", D = "/product/fonts/RookeryNew-";
void ok(string name, bool good, string more = "") { if (!good) red++; Console.WriteLine((good ? "ok   " : "RED  ") + name + (good ? "" : " — " + more)); }
/* each case is a new process life: the one static field is made again */
(string page, string line) life(Action phone, string? classId = null, bool on = true)
{
    Phone.Sdk = 34; Phone.VarAxis = null; Phone.Overlay = "Rookery-Regular"; Phone.Throws = false; Phone.Asked = Phone.Drawn = 0; Phone.Files.Clear(); Phone.Families.Clear();
    Phone.Families["sans-serif"] = [("/system/fonts/Roboto-Regular.ttf", 400, false, 0), ("/system/fonts/Roboto-Regular.ttf", 700, false, 0)];
    Phone.Families["Rookery-Regular"] = [(D + "Regular.ttf", 400, false, 0), (D + "Medium.ttf", 500, false, 0), (D + "Bold.ttf", 700, false, 0), (D + "Italic.otf", 400, true, 0)];
    foreach (var p in new[] { "Regular.ttf", "Medium.ttf", "Bold.ttf", "Italic.otf" }) Phone.Files[D + p] = 200_000;
    Phone.Files["/system/fonts/Roboto-Regular.ttf"] = 2_000_000;
    phone();
    SPIXI.PhoneFontFlags.On = on;
    IXICore.Meta.Logging.lines.Clear();
    var find = typeof(Spixi.PhoneFont).GetMethod("find", BindingFlags.NonPublic | BindingFlags.Static)!.CreateDelegate<Func<string>>();
    (string, string) got = ("", "");
    Spixi.PhoneFont.block = new Lazy<string>(find);   // run.mjs takes `private` and `readonly` off this one field
    Spixi.PhoneFont.warm();
    typeof(Spixi.PhoneFont).GetField("asked", BindingFlags.NonPublic | BindingFlags.Static)?.SetValue(null, 0);
    var pages = new List<string>();
    Parallel.For(0, 8, _ => { string p = Spixi.PhoneFont.page(html, classId); lock (pages) pages.Add(p); });
    got = (pages.OrderBy(p => p.Length).First(), "");
    if (on) _ = Spixi.PhoneFont.block.Value;   // a mini app does not wait for warm()
    probes = pages.Count(p => p.Contains("<script>"));
    lock (IXICore.Meta.Logging.lines) return (got.Item1, string.Join("|", IXICore.Meta.Logging.lines.Select(l => Regex.Replace(l, @"\d+$", "N"))));
}
void same(string name, string line, Action phone, string? classId = null, bool on = true) { var (p, l) = life(phone, classId, on); ok(name, ReferenceEquals(p, html) && l == (test ? line : "") && probes == 0, l + " " + p); }

var (own, log) = life(() => { });
ok("the Motorola: four files, in front of the stack", Regex.Matches(own, "@font-face").Count == 4 && own.Contains("Bold.ttf\");font-weight:700;") && own.Contains("Italic.otf\");font-weight:400;font-style:italic") && own.Contains("--font-ui-native:\"Spixi Phone Font\",system-ui,") && own.EndsWith("</style></head><body></body></html>"), own);
ok("found one time for eight pages and warm(), one line in the log", log == (test ? "[FONT] own files=RookeryNew-Regular.ttf,RookeryNew-Medium.ttf,RookeryNew-Bold.ttf,RookeryNew-Italic.otf ms=N" : "") && Phone.Drawn == 5, log + " " + Phone.Drawn);
ok("only the first page of a test build has the probe", probes == (test ? 1 : 0), "" + probes);
var (both, _) = life(() => Phone.Families["sans-serif"] = Phone.Families["Rookery-Regular"]);
ok("a phone maker who draws sans-serif with his own font, too", both == own, both);
var (gone, _) = life(() => { Phone.Families["sans-serif"] = Phone.Families["Rookery-Regular"]; Phone.Overlay = "Gone-Regular"; });
ok("... and names one that Android does not know: the font that the phone draws", gone == own, gone);
same("the A52s: sans-serif, nothing is drawn", "[FONT] unnamed ms=N", () => Phone.Overlay = "sans-serif");
ok("… nothing was drawn", Phone.Drawn == 0);
same("no such text in this Android", "[FONT] unnamed ms=N", () => Phone.Overlay = null);
same("an empty name", "[FONT] unnamed ms=N", () => Phone.Overlay = "");
same("a name that Android does not know gives Roboto", "[FONT] same rule=roboto weight=400 file=Roboto-Regular.ttf ms=N", () => Phone.Overlay = "Gone-Regular");
same("a font that is not from a file", "[FONT] same rule=nofile weight=400 file= ms=N", () => Phone.Families["Rookery-Regular"] = [("", 400, false, 0)]);
same("a collection", "[FONT] same rule=place weight=700 file=RookeryNew-All.ttc ms=N", () => Phone.Families["Rookery-Regular"][2].Path = D + "All.ttc");
same("a file that is not there", "[FONT] same rule=size weight=500 file=RookeryNew-Medium.ttf ms=N", () => Phone.Files.Remove(D + "Medium.ttf"));
void one(string axis, float value) { Phone.Sdk = 35; Phone.VarAxis = axis; Phone.VarValue = value; Phone.Families["Rookery-Regular"] = [(D + "Var.ttf", 400, false, 0)]; Phone.Files[D + "Var.ttf"] = 900_000; }
var (vf, _) = life(() => one("wdth", 100));
ok("Android 15: a variable font with one entry keeps its real weights", Regex.Matches(vf, "@font-face").Count == 1 && vf.Contains("Var.ttf\");font-weight:400 700;font-style:normal"), vf);
same("a variable font with a narrow width that Android sets", "[FONT] same rule=axis weight=400 file=RookeryNew-Var.ttf ms=N", () => one("wdth", 75));
same("a variable font with an axis of its own", "[FONT] same rule=axis weight=400 file=RookeryNew-Var.ttf ms=N", () => one("GRAD", 100));
same("Android throws", "[FONT] error ms=N", () => Phone.Throws = true);
same("Android 11", "[FONT] old ms=N", () => Phone.Sdk = 30);
ok("… Android was not asked", Phone.Asked == 0);
same("a mini app", "[FONT] own files=RookeryNew-Regular.ttf,RookeryNew-Medium.ttf,RookeryNew-Bold.ttf,RookeryNew-Italic.otf ms=N", () => { }, "miniapp");
same("the switch OFF", "", () => { }, null, false);
ok("… Android was not asked", Phone.Asked == 0);
Console.WriteLine("RESULT red=" + red);
return red;
