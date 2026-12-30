// revfix2 — syncKeyCover EXECUTED over the stand-ins of Fakes.cs, one platform arm per build. It proves the logic of the file, not the platform.
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui.Controls;
namespace SPIXI
{
    public class LockPage : SpixiContentPage { public bool ready = true; public bool hasWebUi() => ready; }
    public partial class SpixiContentPage : ContentPage
    {
        protected WebView? _webView = null;
        private static readonly object preloadLock = new object();
        private class PreloadOp { public LockPage target = new(); public ContentView stage = new(); public Grid hostGrid = new(); public bool modalMode = true; }
        private static PreloadOp? activePreload = null, modalOverlayOp = null;
        private static bool privacyShieldForeground = false;
        private static List<(Grid grid, ContentView view)> privacyShields = new();

        // as SpixiContentPage.cs has it (a pin of pins-revfix15 holds the original)
        private static List<Page> pagesOnScreen(INavigation nav) => new Page?[] { nav.NavigationStack.LastOrDefault(), overlayHost }.Concat(nav.ModalStack).OfType<Page>().Distinct().ToList();
        private static SpixiContentPage? overlayHost = null;
        static Nav Root => ((NavigationPage)Application.Current!.MainPage!).Navigation;

        static int pass = 0, fail = 0;
        static void Is(string what, bool good) { if (good) pass++; else { fail++; Console.WriteLine("  RED " + what); } }
        static T Put<T>(Grid g, T v, string name, bool web, bool nested) where T : View   // the view, with a native wrapper round the web view when nested
        {
            FakeView n = FakePlatform.Make(name, web && !nested);
            if (nested) n.Kids.Add(FakePlatform.Make(name + ".web", true));
            v.Handler = new() { PlatformView = n }; g.Children.Add(v); return v;
        }
        static FakeView N(VisualElement v) => (FakeView)v.Handler!.PlatformView!;
        static FakeView Web(VisualElement v) => N(v).Kids.Count > 0 ? N(v).Kids[0] : N(v);
        static string Now() => FakeView.Focused?.Name ?? "-";
        static bool CanTake(FakeView v) { (FakeView? was, FakeView? caret, FakeView? over) = (FakeView.Focused, FakeView.Caret, FakeView.Top); FakeView.Top = null; bool ok = FakePlatform.Focus(v); (FakeView.Focused, FakeView.Caret, FakeView.Top) = (was, caret, over); return ok; }   // by the view alone, without MAUI's container
        static string Types() => win ? FakeView.Caret?.Name ?? "-" : Now();   // where a typed letter goes

        Grid g = new(); WebView home = null!; ContentView chat = null!, spare = null!; ContentView? shield;
        static readonly bool win =
#if WINDOWS
            true,
#else
            false,
#endif
            apple =
#if WINDOWS || ANDROID
            false;
#else
            true;
#endif
        static SpixiContentPage World()
        {
            activePreload = modalOverlayOp = null; privacyShields = new(); privacyShieldForeground = false; Root.ModalStack.Clear(); Root.NavigationStack.Clear(); overlayHost = null; FakeView.Top = null; FakeView.Active = true; FakeView.Popups = 0; IXICore.Meta.Logging.lines.Clear();
            syncKeyCover(); keyCoverHeld.Clear(); keyCoverBack = null; IXICore.Meta.Logging.lines.Clear();
            var w = new SpixiContentPage(); w.g.Handler = new() { PlatformView = FakePlatform.Make("panel", false) };
            w.home = Put(w.g, new WebView(), "home", true, false); w.chat = Put(w.g, new ContentView(), "chat", true, true); w.spare = Put(w.g, new ContentView(), "spare", true, true);
            w.Content = w.g; overlayHost = w; Root.NavigationStack.Add(w);
            FakeView.Focused = FakeView.Caret = Web(w.chat); return w;
        }
        void CoverUp() { shield = Put(g, new ContentView(), "shield", false, false); privacyShields.Add((g, shield)); privacyShieldForeground = true; syncKeyCover(); }
        void CoverDown() { g.Children.Remove(shield!); privacyShields.Clear(); privacyShieldForeground = false; syncKeyCover(); }
        PreloadOp Stage(string name)
        {
            var op = new PreloadOp { hostGrid = g }; op.stage = Put(g, new ContentView(), name, true, true); op.target._webView = LockWeb(Web(op.stage));
            activePreload = op; syncKeyCover(); return op;
        }
        static WebView LockWeb(FakeView native) => new WebView { Handler = new() { PlatformView = native }, Parent = new Grid { Handler = new() { PlatformView = FakePlatform.Make("panel of the lock", false) } } };
        /** The lock is a modal page now, as MAUI does it: a new native view under a new root that lies over all, its page still to come. */
        static FakeView Push(LockPage p)
        {
            FakeView root = FakePlatform.Make("panel root", false), web = FakePlatform.Make("modal.web", true);
            p._webView = LockWeb(web); web.Page = false; Grid own = (Grid)p._webView.Parent!; own.Children.Add(p._webView); p.Content = own; root.Kids.Add(web); root.Kids.Add((FakeView)((Grid)p._webView.Parent!).Handler!.PlatformView!);
            Root.ModalStack.Add(p); if (win) { FakeView.Top = root; FakePlatform.Focus(web); }
            return web;
        }
        static void Pop() { Root.ModalStack.RemoveAt(Root.ModalStack.Count - 1); FakeView.Top = null; FakeView.Focused = FakeView.Caret = null; }
        static void Show(PreloadOp op) { modalOverlayOp = op; activePreload = null; syncKeyCover(); }
        bool Covered(params VisualElement[] vs) => vs.All(v => (apple || !CanTake(Web(v))) && (win || !FakePlatform.Reads(N(v))));
        bool Free(params VisualElement[] vs) => vs.All(v => CanTake(Web(v)) && FakePlatform.Reads(N(v)) && FakePlatform.Reads(Web(v)));
        static string Sink => win ? "panel" : "-";

        static int Main()
        {
            var w = World(); w.CoverUp();
            Is("1 the cover that waits: every page covered, nobody types", w.Covered(w.home, w.chat, w.spare) && Now() == Sink);
            var op = w.Stage("lock");
            Is("2 staging: still covered, the lock itself is free", w.Covered(w.home, w.chat, w.spare) && w.Free(op.stage) && Now() == Sink);
            var late = Put(w.g, new ContentView(), "late", true, true); syncKeyCover();
            Is("3 a view that comes late is covered at the next call", w.Covered(late));
            Show(op); w.CoverDown();
            Is("4 shown: the lock has the focus, the pages stay covered", Now() == "lock.web" && w.Covered(w.home, w.chat, w.spare, late));
            syncKeyCover(); syncKeyCover();
            Is("5 more calls change nothing", Now() == "lock.web" && w.Covered(w.home, w.chat, w.spare, late));
            modalOverlayOp = null; syncKeyCover();
            Is("6 closed: every page has its keys back, the caret's page has the focus", w.Free(w.home, w.chat, w.spare, late) && (apple || Now() == "chat.web") && keyCoverHeld.Count == 0 && !CanTake(N(w.g)) | apple);

            w = World(); w.CoverUp(); op = w.Stage("lock"); Push(op.target); w.CoverDown();
            Is("7 the modal way, still staging: covered", w.Covered(w.home, w.chat));
            if (!win) FakeView.Focused = null; activePreload = null; syncKeyCover();
            Is("8 the modal way, done: Windows keeps the pages below covered; on the others they are free again, and none takes the focus from the modal lock",
                win ? w.Covered(w.home, w.chat, w.spare) && Now() == "modal.web" : w.Free(w.home, w.chat, w.spare) && Now() == "-");

            w = World(); var low = w.Stage("settings"); Show(low);
            Is("9 a Settings lock with no cover", Now() == "settings.web" && w.Covered(w.home, w.chat, w.spare));
            w.CoverUp(); var top = w.Stage("lock");
            Is("10 the app lock stages over it: the Settings lock is covered too", w.Covered(low.stage, w.chat) && w.Free(top.stage));
            Push(top.target); w.CoverDown(); activePreload = null; syncKeyCover();
            Is("11 the app lock went modal: it has the keys (Windows); the pages stay covered", (win ? w.Covered(low.stage) && Now() == "modal.web" : w.Free(low.stage) && Now() == "settings.web") && w.Covered(w.home, w.chat, w.spare));
            Pop(); syncKeyCover();
            Is("11b the app lock is gone: the Settings lock can take its password again, the pages stay covered", w.Free(low.stage) && w.Covered(w.home, w.chat, w.spare) && Types() == "settings.web");
            modalOverlayOp = null; syncKeyCover();
            Is("12 both gone: free, the caret's page has the focus", w.Free(w.home, w.chat, w.spare) && (apple || Now() == "chat.web"));

            w = World(); low = w.Stage("settings"); Show(low); Web(w.spare).Dead = N(w.spare).Dead = true; w.g.Children.Remove(w.spare);
            bool threw = false; try { syncKeyCover(); modalOverlayOp = null; syncKeyCover(); syncKeyCover(); } catch (Exception) { threw = true; }
            Is("13 a page disposed while it was covered: nothing throws, the others are free, nothing is held", !threw && w.Free(w.home, w.chat) && keyCoverHeld.Count == 0);

            w = World(); low = w.Stage("settings"); Show(low); Web(w.chat).Dead = true;
            threw = false; try { syncKeyCover(); modalOverlayOp = null; syncKeyCover(); } catch (Exception) { threw = true; }
            Is("14 the page that had the focus is disposed and still in the grid: nothing throws, the rest comes back", !threw && w.Free(w.home));

            w = World(); privacyShields.Add((w.g, Put(w.g, new ContentView(), "shield", false, false))); syncKeyCover();
            Is("15 the cover of a plain background covers no keys", w.Free(w.home, w.chat) && Now() == "chat.web");
            Is("16 no line in the log on the good ways", !IXICore.Meta.Logging.lines.Any());

            w = World(); N(w.home).Dead = Web(w.home).Dead = true; low = w.Stage("lock"); Show(low);
            Is("17 one dead view in the grid does not stop the rest: covered, and the lock has the focus", w.Covered(w.chat, w.spare) && Now() == "lock.web");
            modalOverlayOp = null; syncKeyCover();
            Is("18 and all of it comes back", w.Free(w.chat, w.spare) && keyCoverHeld.Count == 0);

            w = World(); var modal = new Grid { Handler = new() { PlatformView = FakePlatform.Make("panel2", false) } }; var dev = Put(modal, new WebView(), "dev", true, false); FakeView.Focused = N(dev);
            var s2 = Put(modal, new ContentView(), "shield2", false, false); w.shield = Put(w.g, new ContentView(), "shield", false, false);
            Root.ModalStack.Add(new Page());
            privacyShields.Add((w.g, w.shield)); privacyShields.Add((modal, s2)); privacyShieldForeground = true; syncKeyCover();
            Is("19 a modal page on top: covered too, and the focus waits inside it", w.Covered(w.home, w.chat, dev) && Now() == (win ? "panel2" : "-"));
            privacyShields.Clear(); modal.Children.Remove(s2); w.CoverDown();
            Is("20 and it has its focus back", w.Free(w.home, w.chat, dev) && (apple || Now() == "dev"));

            w = World(); var gone = new Grid { Handler = new() { PlatformView = FakePlatform.Make("panel3", false) } }; FakePlatform.Detach(gone.Handler.PlatformView);
            w.shield = Put(w.g, new ContentView(), "shield", false, false); privacyShields.Add((w.g, w.shield)); privacyShields.Add((gone, new ContentView())); privacyShieldForeground = true; syncKeyCover();
            Is("21 the last cover belongs to a page that is gone: the next one holds the focus", w.Covered(w.home, w.chat, w.spare) && Now() == Sink);

            // a page of its own layer (a mini app) is in front: the lock comes as a modal page
            w = World(); var app = new SpixiContentPage(); app.g.Handler = new() { PlatformView = FakePlatform.Make("panel of the app", false) }; app.Content = app.g; app.home = Put(app.g, new WebView(), "app", true, false);
            Root.NavigationStack.Add(app); FakeView.Focused = FakeView.Caret = Web(app.home);
            app.CoverUp(); op = app.Stage("lock"); FakeView web = Push(op.target); app.CoverDown(); syncKeyCover(true);
            Is("22 a lock over a mini app, its page still to come: nobody types", !win || (Types() == "-" && w.Covered(w.home, w.chat) && app.Covered(app.home)));
            web.Page = true; syncKeyCover(true);
            Is("23 its page is there: the password field has the caret, with no click, and the panel of the lock is no tab stop", !win || (Types() == "modal.web" && !CanTake(N((Grid)op.target._webView!.Parent!))));
            activePreload = null; syncKeyCover(); syncKeyCover();
            Is("24 the end of the present changes nothing", !win || (Types() == "modal.web" && app.Covered(app.home) && w.Covered(w.home, w.chat, w.spare)));
            Pop(); syncKeyCover();
            Is("25 unlocked: the mini app has its caret again, every page its keys", !win || (Types() == "app" && app.Free(app.home) && w.Free(w.home, w.chat, w.spare) && keyCoverHeld.Count == 0));
            FakeView.Focused = FakeView.Caret = null; syncKeyCover(); syncKeyCover(true);
            Is("26 one time only", Types() == "-");

            // the lock comes while another window is the active one
            w = World(); FakeView.Active = false; FakeView.Caret = null; w.CoverUp(); op = w.Stage("lock"); Show(op); w.CoverDown(); FakeView.Active = true; syncKeyCover();
            bool hollow = Types() == "-"; syncKeyCover(true);
            Is("27 the window comes to the front: the caret is in the password field (a plain call does not bring it)", !win || (hollow && Types() == "lock.web" && w.Covered(w.home, w.chat, w.spare)));
            FakeView.Popups = 1; FakeView.Focused = FakeView.Caret = null; syncKeyCover(true);
            Is("28 an alert over the lock keeps the keys", !win || Types() == "-");
            FakeView.Popups = 0; op.target.ready = false; syncKeyCover(true);
            Is("29 a lock with no page: nobody types", !win || (Types() == "-" && w.Covered(w.home, w.chat, w.spare)));

            w = World(); var cold = new LockPage(); web = FakePlatform.Make("cold.web", true); cold._webView = LockWeb(web); Root.NavigationStack.Clear(); Root.NavigationStack.Add(cold); overlayHost = null; FakeView.Focused = web; FakeView.Caret = null; syncKeyCover(true);
            Is("30 the lock of a cold start", !win || (Types() == "cold.web" && keyCoverHeld.Count == 0));
            w = World(); syncKeyCover(true);
            Is("31 no lock: a window that comes to the front changes nothing", Now() == "chat.web" && w.Free(w.home, w.chat, w.spare) && keyCoverHeld.Count == 0);
            // a Settings lock that came as a modal page, and the app lock loads over it
            w = World(); op = w.Stage("settings"); web = Push(op.target); web.Page = true; w.CoverDown(); syncKeyCover(true); bool own = Types() == "modal.web"; w.Stage("lock"); syncKeyCover();
            Is("32 a modal lock below a lock that loads: nobody types; the lock below is covered", !win || (own && Types() == "-" && !CanTake(web)));
            activePreload = null; syncKeyCover();
            Is("33 the upper one goes: the lock below has the caret again, the pages stay covered", !win || (Types() == "modal.web" && w.Covered(w.home, w.chat, w.spare)));
            Console.WriteLine("KEYCOVER pass=" + pass + " fail=" + fail);
            return fail == 0 ? 0 : 1;
        }
    }
}
