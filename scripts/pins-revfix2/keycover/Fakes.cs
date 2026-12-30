// Stand-ins for the MAUI and platform types that SpixiContentPage.KeyCover.cs names, with the behaviour that the platform sources give them:
//   WinUI: Focus() answers false for an element that is no tab stop; IsTabStop = false does NOT take the focus away. Android: Focusable = false drops the
//   focus and FocusableInTouchMode; a disposed view throws in every member AND in GetHashCode (here the
//   focus moves at once; MAUI posts it to the next turn). UIKit: EndEditing drops the first responder of a subtree.
//   WebView2 (WebView2.cpp, HandleGettingFocus / HandleGotFocus): the caret inside the page (Caret) comes only when the control GETS the focus of WinUI, with its page there
//   (Page) and in an active window; a control that has the focus already gets nothing by Focus(). MAUI's modal container (WindowRootViewContainer): no focus outside the top page (Top).
using System;
using System.Collections.Generic;
namespace IXICore.Meta { public static class Logging { public static List<string> lines = new(); public static void error(string s) => lines.Add("E " + s); public static void warn(string s) => lines.Add("W " + s); } }
namespace Microsoft.Maui { public interface IView { } public class IViewHandler { public object? PlatformView; } }
namespace Microsoft.Maui.ApplicationModel { public static class MainThread { public static bool IsMainThread => true; public static void BeginInvokeOnMainThread(Action a) => a(); } }
namespace Microsoft.Maui.Controls
{
    public class Element { public Element? Parent; }
    public interface INavigation { IReadOnlyList<Page> ModalStack { get; } IReadOnlyList<Page> NavigationStack { get; } }
    public class VisualElement : Element, IView { public IViewHandler? Handler; public bool Focus() { FakePlatform.Focus(Handler?.PlatformView); return true; } }
    public class View : VisualElement { }
    public class ContentView : View { }
    public class WebView : View { }
    public class Grid : View { public IList<IView> Children = new List<IView>(); }
    public class Page : VisualElement { public Nav Navigation = new(); }
    public class ContentPage : Page { public View? Content; }
    public class Nav : INavigation { public List<Page> ModalStack = new(), NavigationStack = new(); IReadOnlyList<Page> INavigation.ModalStack => ModalStack; IReadOnlyList<Page> INavigation.NavigationStack => NavigationStack; }
    public class NavigationPage : Page { }
    public class Application : Element { public static Application? Current = new(); public Page? MainPage = new NavigationPage(); }
}
public class FakeView
{
    public static FakeView? Focused, Caret, Top; public static bool Active = true; public static int Popups; public bool Page = true; public string Name = ""; public bool Dead; public List<FakeView> Kids = new();
    protected void Live() { if (Dead) throw new ObjectDisposedException(Name); }
    public bool Has(FakeView? v) => v != null && (v == this || Kids.Exists(k => k.Has(v)));
}
#if WINDOWS
namespace Microsoft.UI.Xaml
{
    public enum FocusState { Programmatic } public class XamlRoot { public static XamlRoot One = new(); }
    public class DependencyObject : FakeView { }
    public class UIElement : DependencyObject { public bool Stop; public bool IsTabStop { get => Stop; set => Stop = value; } public XamlRoot? XamlRoot = XamlRoot.One; public bool Gone; public bool Focus(FocusState s)
        {
            if (!Stop || Gone || (Top != null && !Top.Has(this))) return false;
            if (Focused != this) { Focused = this; Caret = Page && Active && !Name.StartsWith("panel") ? this : null; }
            return true;
        }
    }
}
namespace Microsoft.UI.Xaml.Input { public static class FocusManager { public static object? GetFocusedElement(XamlRoot r) => FakeView.Focused; } }
namespace Microsoft.UI.Xaml.Media { public static class VisualTreeHelper { public static IReadOnlyList<object> GetOpenPopupsForXamlRoot(XamlRoot r) => new object[FakeView.Popups]; public static int GetChildrenCount(DependencyObject d) => d.Kids.Count; public static DependencyObject GetChild(DependencyObject d, int i) => (DependencyObject)d.Kids[i]; } }
public static class FakePlatform
{
    public static FakeView Make(string n, bool web) => new Microsoft.UI.Xaml.UIElement { Name = n, Stop = web };
    public static bool Reads(FakeView v) => true;   // no accessibility arm on Windows
    public static void Detach(object v) => ((Microsoft.UI.Xaml.UIElement)v).Gone = true;
    public static bool Focus(object? v) => v is Microsoft.UI.Xaml.UIElement e && e.Focus(0);
}
#elif ANDROID
namespace Android.Views
{
    public enum ImportantForAccessibility { Auto, NoHideDescendants }
    public class View : FakeView
    {
        bool f, t; ImportantForAccessibility i;
        public bool Focusable { get { Live(); return f; } set { Live(); f = value; if (!value) { t = false; if (Focused == this) Focused = null; } } }
        public bool FocusableInTouchMode { get { Live(); return t; } set { Live(); t = value; if (value) f = true; } }
        public bool IsFocused { get { Live(); return Focused == this; } }
        public ImportantForAccessibility ImportantForAccessibility { get { Live(); return i; } set { Live(); i = value; } }
        public bool RequestFocus() { Live(); if (!f) return false; Focused = this; return true; }
        public override int GetHashCode() { Live(); return 1; } public override bool Equals(object? o) { Live(); return ReferenceEquals(this, o); }
    }
    public class ViewGroup : View { public int ChildCount { get { Live(); return Kids.Count; } } public View? GetChildAt(int n) => (View)Kids[n]; }
}
public static class FakePlatform
{
    public static FakeView Make(string n, bool web) => new Android.Views.ViewGroup { Name = n, FocusableInTouchMode = web };
    public static bool Reads(FakeView v) => ((Android.Views.View)v).ImportantForAccessibility == Android.Views.ImportantForAccessibility.Auto;
    public static void Detach(object v) { }
    public static bool Focus(object? v) => v is Android.Views.View e && e.RequestFocus();
}
#else
// The form of the real API (dotnet/macios, src/uikit.cs): AccessibilityElementsHidden is a member of UIView, EndEditing an extension method in a class of its own.
namespace UIKit
{
    public class UIView : FakeView { public bool AccessibilityElementsHidden { get; set; } }
    public static class UIView_UITextField { public static bool EndEditing(this UIView This, bool force) { if (This.Has(FakeView.Focused)) FakeView.Focused = null; return true; } }
}
public static class FakePlatform
{
    public static FakeView Make(string n, bool web) => new UIKit.UIView { Name = n };
    public static bool Reads(FakeView v) => !((UIKit.UIView)v).AccessibilityElementsHidden;
    public static void Detach(object v) { }
    public static bool Focus(object? v) { FakeView.Focused = (FakeView?)v; return true; }
}
#endif
