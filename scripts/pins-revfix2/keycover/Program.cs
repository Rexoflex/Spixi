// revfix2 — syncKeyCover EXECUTED over the stand-ins of Fakes.cs, one platform arm per build. It proves the logic of the file, not the platform.
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui.Controls;
namespace SPIXI
{
    public class LockPage : SpixiContentPage { }
    public partial class SpixiContentPage : Page
    {
        protected WebView? _webView = null;
        private static readonly object preloadLock = new object();
        private class PreloadOp { public SpixiContentPage target = new(); public ContentView stage = new(); public Grid hostGrid = new(); public bool modalMode = true; }
        private static PreloadOp? activePreload = null, modalOverlayOp = null;
        private static bool privacyShieldForeground = false;
        private static List<(Grid grid, ContentView view)> privacyShields = new();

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
        static bool CanTake(FakeView v) { FakeView? was = FakeView.Focused; bool ok = FakePlatform.Focus(v); FakeView.Focused = was; return ok; }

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
            activePreload = modalOverlayOp = null; privacyShields = new(); privacyShieldForeground = false; ((NavigationPage)Application.Current!.MainPage!).Navigation.ModalStack.Clear(); IXICore.Meta.Logging.lines.Clear();
            syncKeyCover(); keyCoverHeld.Clear(); keyCoverBack = null; IXICore.Meta.Logging.lines.Clear();
            var w = new SpixiContentPage(); w.g.Handler = new() { PlatformView = FakePlatform.Make("panel", false) };
            w.home = Put(w.g, new WebView(), "home", true, false); w.chat = Put(w.g, new ContentView(), "chat", true, true); w.spare = Put(w.g, new ContentView(), "spare", true, true);
            FakeView.Focused = Web(w.chat); return w;
        }
        void CoverUp() { shield = Put(g, new ContentView(), "shield", false, false); privacyShields.Add((g, shield)); privacyShieldForeground = true; syncKeyCover(); }
        void CoverDown() { g.Children.Remove(shield!); privacyShields.Clear(); privacyShieldForeground = false; syncKeyCover(); }
        PreloadOp Stage(string name)
        {
            var op = new PreloadOp { hostGrid = g }; op.stage = Put(g, new ContentView(), name, true, true); op.target._webView = new WebView { Handler = new() { PlatformView = Web(op.stage) } };
            activePreload = op; syncKeyCover(); return op;
        }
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

            w = World(); w.CoverUp(); op = w.Stage("lock"); ((NavigationPage)Application.Current!.MainPage!).Navigation.ModalStack.Add(new LockPage()); w.CoverDown();
            Is("7 the modal way, still staging: covered", w.Covered(w.home, w.chat));
            FakeView.Focused = null; activePreload = null; syncKeyCover();
            Is("8 the modal way, done: the pages below are free again, none takes the focus from the modal lock", w.Free(w.home, w.chat, w.spare) && Now() == "-");

            w = World(); var low = w.Stage("settings"); Show(low);
            Is("9 a Settings lock with no cover", Now() == "settings.web" && w.Covered(w.home, w.chat, w.spare));
            w.CoverUp(); var top = w.Stage("lock");
            Is("10 the app lock stages over it: the Settings lock is covered too", w.Covered(low.stage, w.chat) && w.Free(top.stage));
            ((NavigationPage)Application.Current!.MainPage!).Navigation.ModalStack.Add(new LockPage()); w.CoverDown(); activePreload = null; syncKeyCover();
            Is("11 the app lock went modal: the Settings lock can take its password again, the pages stay covered", w.Free(low.stage) && w.Covered(w.home, w.chat, w.spare) && Now() == "settings.web");
            ((NavigationPage)Application.Current!.MainPage!).Navigation.ModalStack.Clear(); modalOverlayOp = null; syncKeyCover();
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
            ((NavigationPage)Application.Current!.MainPage!).Navigation.ModalStack.Add(new Page());
            privacyShields.Add((w.g, w.shield)); privacyShields.Add((modal, s2)); privacyShieldForeground = true; syncKeyCover();
            Is("19 a modal page on top: covered too, and the focus waits inside it", w.Covered(w.home, w.chat, dev) && Now() == (win ? "panel2" : "-"));
            privacyShields.Clear(); modal.Children.Remove(s2); w.CoverDown();
            Is("20 and it has its focus back", w.Free(w.home, w.chat, dev) && (apple || Now() == "dev"));

            w = World(); var gone = new Grid { Handler = new() { PlatformView = FakePlatform.Make("panel3", false) } }; FakePlatform.Detach(gone.Handler.PlatformView);
            w.shield = Put(w.g, new ContentView(), "shield", false, false); privacyShields.Add((w.g, w.shield)); privacyShields.Add((gone, new ContentView())); privacyShieldForeground = true; syncKeyCover();
            Is("21 the last cover belongs to a page that is gone: the next one holds the focus", w.Covered(w.home, w.chat, w.spare) && Now() == Sink);
            Console.WriteLine("KEYCOVER pass=" + pass + " fail=" + fail);
            return fail == 0 ? 0 : 1;
        }
    }
}
