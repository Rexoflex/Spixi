/* What the cut-out text stands on: MAUI's Application (its three theme fields and the one event), a phone, the pages with their documents, and the views that an activity makes for them.
 * Each scene ends with what the user sees: the theme of the document that each page has loaded, and how often it was loaded. */
using System;
using System.Collections.Generic;
using System.Linq;
using Microsoft.Maui;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using SPIXI;
using SPIXI.Lang;

static class Phone { public static bool dark; }

namespace Microsoft.Maui
{
    public interface IApplication { void ThemeChanged(); }
    public interface IPlatformApplication { static IPlatformApplication? Current; IApplication Application { get; } }
}
namespace Microsoft.Maui.ApplicationModel
{
    public enum AppTheme { Unspecified, Light, Dark }
    public static class MainThread { public static bool IsMainThread => true; public static void BeginInvokeOnMainThread(Action a) => a(); }
    public static class Platform { public static object? CurrentActivity; }
}
namespace Microsoft.Maui.Controls
{
    public class ThemeArgs : EventArgs { public AppTheme RequestedTheme; }
    public class Application : IApplication   // Application.cs 210-305, 565: read once in the constructor; a setter that drops an equal value; one event for a change
    {
        public static Application? Current;
        AppTheme platform = now(), last = now(), user;
        static AppTheme now() => Phone.dark ? AppTheme.Dark : AppTheme.Light;
        public Application() { Current = this; }
        public AppTheme UserAppTheme { get => user; set { user = value; trigger(); } }
        public AppTheme RequestedTheme => user != AppTheme.Unspecified ? user : platform;
        public event EventHandler<ThemeArgs>? RequestedThemeChanged;
        void trigger() { if (RequestedTheme == last) return; last = RequestedTheme; App.events++; RequestedThemeChanged?.Invoke(this, new ThemeArgs { RequestedTheme = last }); }
        void IApplication.ThemeChanged() { platform = now(); trigger(); }
    }
}
namespace Microsoft.Maui.Graphics { public class Color { public static Color FromArgb(string s) => new(); } }
namespace Microsoft.Maui.Storage { public class Preferences { public static readonly Preferences Default = new(); public void Set(string k, int v) { } } }
namespace IXICore.Meta { public static class Logging { public static void info(string s) { } } }
namespace SPIXI.Lang
{
    public static class SpixiLocalization
    {
        static readonly Dictionary<string, string> d = new();
        public static void addCustomString(string k, string v) => d[k] = v;
        public static string getLocalizedString(string k) => d[k];
    }
}
namespace SPIXI
{
    public enum ColdMark { ActIn }
    public static class P1Perf { public static void cold(ColdMark m) { } }
    public static class S16FixRules { public static string themeWord(string s) => s; public static string androidCfgWords(object? a) => ""; public static string bit(bool b) => b ? "1" : "0"; }

    /** A page: its document (the theme that was baked into it), and the native view of the activity that shows it. */
    public class Page
    {
        public string doc = bake();
        public View? view;
        static string bake() => SpixiLocalization.getLocalizedString("SpixiThemeName");
        public void reload() { doc = bake(); App.made++; view?.load(doc); }
        public void push(string theme) => view?.set(theme);
    }
    /** A view of one activity: it loads the document of its page when it is made; a pushed theme reaches a document that has loaded. */
    public class View
    {
        public string shown; public int loads = 1;
        public View(string doc) { shown = doc; }
        public void load(string doc) { shown = doc; loads++; }
        public void set(string theme) => shown = theme;
    }
    public static class SpixiContentPage   // the bars: only the window of an activity that has its content may be painted
    {
        public static void repaintSystemBarsFor(object? page) { if (MainActivity.Instance is { content: false }) App.early++; }
    }
    public static class UIHelpers
    {
        public static bool documentsHaveOldTheme;   // as the app's: a push sets it, new documents end it (pins-small1/a-cs t1)
        public static void pushThemeToAllPages() { documentsHaveOldTheme = true; foreach (Page p in App.pages) p.push(ThemeManager.getResolvedAppearanceName()); SpixiContentPage.repaintSystemBarsFor(null); }
        public static void reloadAllPages() { documentsHaveOldTheme = false; foreach (Page p in App.pages) p.reload(); }
    }
}

partial class App : Application, IPlatformApplication
{
    public static List<Page> pages = new(); public static bool isInForeground;
    public static int events, made, early;
    IApplication IPlatformApplication.Application => this;
    /** The process starts, with or without a screen: the constructor of the app reads the theme and makes the first page. */
    public App(ThemeAppearance pick) { events = made = early = 0; UIHelpers.documentsHaveOldTheme = false; IPlatformApplication.Current = this; MainActivity.Instance = null; ThemeManager.loadTheme("spixiui", pick); wire(); pages = new() { new Page() }; }
}

class Bundle { }
class MauiActivity
{
    public bool content;
    protected virtual void OnCreate(Bundle? bundle) { foreach (Page p in App.pages) p.view = new View(p.doc); content = true; }   // CreatePlatformWindow: a new view for each page, with the document that the page has
    /** The activity is in front and the phone changes: MAUI's own way. */
    public static void change(bool dark) { Phone.dark = dark; IPlatformApplication.Current!.Application.ThemeChanged(); }
}
partial class MainActivity : MauiActivity
{
    public static MainActivity? Instance;
    public static MainActivity open() { var a = new MainActivity(); a.OnCreate(null); return a; }
    public void gone() { content = true; }   // destroyed by the system: the object stays in Instance
}

static class Scenes
{
    static int red, all;
    static void scene(string name, bool ok) { all++; if (!ok) red++; Console.WriteLine((ok ? "ok  " : "RED ") + name + " [shown=" + string.Join(",", App.pages.Select(p => p.view?.shown)) + " loads=" + string.Join(",", App.pages.Select(p => p.view?.loads)) + " events=" + App.events + " made=" + App.made + " early=" + App.early + "]"); }
    static bool seen(string theme) => App.pages.All(p => p.view!.shown == theme && p.view.loads == 1) && SpixiLocalization.getLocalizedString("SpixiThemeName") == theme && App.early == 0;

    static int Main()
    {
        foreach (bool night in new[] { true, false })
        {
            string was = night ? "dark" : "light", now = night ? "light" : "dark";
            Phone.dark = night; new App(ThemeAppearance.automatic);
            Phone.dark = !night; MainActivity.open();
            scene($"system: started with no screen while the phone was {was}, opened when it is {now}", seen(now) && App.events == 1 && App.made == 1);
            App.pages.Add(new Page());
            scene("  a page that is made later", App.pages[^1].doc == now);
            App.pages[^1].view = new View(App.pages[^1].doc);
            MauiActivity.change(night);
            scene("  a change with the app in front: pushed, no document is made again", App.pages.All(p => p.view!.shown == was && p.view.loads == 1) && App.made == 1);

            Phone.dark = night; new App(ThemeAppearance.automatic); MainActivity first = MainActivity.open(); App.pages.Add(new Page()); App.pages[1].view = new View(was);
            first.gone(); Phone.dark = !night; MainActivity.open();
            scene("system: a second activity, the phone changed while there was none", seen(now) && App.events == 1);

            /* the phone changes in front of the user, then the system makes the activity again in the same process */
            Phone.dark = night; new App(ThemeAppearance.automatic); first = MainActivity.open(); MauiActivity.change(!night); App.pages.Add(new Page()); App.pages[1].view = new View(App.pages[1].doc);
            first.gone(); first = MainActivity.open();
            scene($"system: the phone changed from {was} to {now} with the app in front, then a second activity", seen(now) && App.made == 2);
            first.gone(); first = MainActivity.open();
            scene("  a third activity, no change since", seen(now) && App.made == 2);
            MauiActivity.change(night); MauiActivity.change(!night); App.pages.Add(new Page()); MauiActivity.change(night); first.gone(); MainActivity.open();
            scene("  there and back with a page made in between, then one more activity", seen(was));
            Phone.dark = night; new App(ThemeAppearance.automatic); first = MainActivity.open(); ThemeManager.changeAppearance(night ? ThemeAppearance.light : ThemeAppearance.dark); UIHelpers.pushThemeToAllPages();
            first.gone(); MainActivity.open();
            scene($"own choice {now} in front of the user, then a second activity", seen(now));

            foreach (ThemeAppearance pick in new[] { ThemeAppearance.light, ThemeAppearance.dark })
            {
                Phone.dark = night; new App(pick); Phone.dark = !night; MainActivity.open();
                scene($"own choice {pick}: the phone changed from {was} to {now}", seen(pick.ToString()) && App.made == 0);
            }
            Phone.dark = night; new App(ThemeAppearance.automatic); first = MainActivity.open();
            scene($"an ordinary start, {was}", seen(was) && App.events == 0 && App.made == 0);
            first.gone(); MainActivity.open();
            scene("a second activity, no change", seen(was) && App.events == 0 && App.made == 0);
        }
        Console.WriteLine($"RESULT theme scenes={all} red={red}");
        return red == 0 ? 0 : 1;
    }
}
