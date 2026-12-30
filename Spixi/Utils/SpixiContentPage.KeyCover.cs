using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using System;
using System.Collections.Generic;
using System.Linq;
using Application = Microsoft.Maui.Controls.Application;
using NavigationPage = Microsoft.Maui.Controls.NavigationPage;

namespace SPIXI;

/* THE KEY COVER. A lock is a view over live pages: shown in place, or (Windows) a modal page that MAUI lays over them. InputTransparent and
 * z-order steer the pointer only; they never move the key focus (MAUI on Windows: InputTransparent = IsHitTestVisible, and IsEnabled does
 * nothing for a WebView2, which is no Control). So while LockGuardRules.keysCovered says so, every view in the covered grids except the
 * lock's own stage and the opaque cover is out of the key focus, and keysBelongTo() has it: the lock in front, or, while that one still
 * loads, no page:
 *   Windows      — each focusable element: IsTabStop = false (no Tab, no Focus(), no focus on a press). While the lock loads the host
 *                  panel holds the focus, then the lock's WebView2. An accelerator (F12, Ctrl+F) goes to the focused one only.
 *                  The focus of WinUI and the focus inside the WebView2 are two: the control hands the first one on only when it GETS it
 *                  (WebView2.cpp, HandleGotFocus), so in a window that was not active, or before its page was there, the caret does not
 *                  come. `again` = the lock's page just came, or the window just became active: the focus leaves the control and comes back.
 *   Android      — each focusable view: Focusable = false (this also drops the focus); the covered trees leave the accessibility tree.
 *   iPhone, Mac  — EndEditing on the covered trees (the first responder and its keyboard go); they leave the accessibility tree.
 * What the platforms do with these properties is read in their sources, not run here. State, not steps: syncKeyCover() may be called at any
 * time, any number of times, after every change of the state. When nothing is covered any more each view gets back the value it had, and
 * the element that had the focus has it again (not on iPhone / Mac: the page loses its caret with the first responder). It never throws,
 * never unlocks, never shows or hides a view. */
public partial class SpixiContentPage
{
    // A native view → puts its old values back. By REFERENCE: the hash of a Java view is a call into Java and throws once the view is disposed.
    private static readonly Dictionary<object, Action> keyCoverHeld = new Dictionary<object, Action>(ReferenceEqualityComparer.Instance);
    private static Action? keyCoverBack = null;   // gives the focus back to the element that had it when the cover went up

    /** The opaque cover is up for a lock that is not on screen. (The cover of a plain background is not meant: privacyShieldForeground.) */
    private static bool lockCoverWaits() => privacyShieldForeground && privacyShields.Count > 0;

    private static INavigation? rootNavigation => (Application.Current?.MainPage as NavigationPage)?.Navigation;

#if WINDOWS
    /** The lock that lies over all pages as a modal page; null = there is none. */
    private static LockPage? modalLock() => rootNavigation?.ModalStack.LastOrDefault() as LockPage;

    /** WHO HAS THE KEYS: the lock that the user sees (the top modal page, else the one shown in place, else the lock of a cold start), as soon
     *  as its page can take a password. null = no page: that lock still loads, another one is on its way over it, or no lock is up. */
    private static SpixiContentPage? keysBelongTo(PreloadOp? shown, PreloadOp? staging)
    {
        Page? front = rootNavigation?.ModalStack.LastOrDefault() ?? shown?.target ?? rootNavigation?.NavigationStack.LastOrDefault();
        return staging == null && front is LockPage lockPage && lockPage.hasWebUi() ? lockPage : null;
    }
#else
    // A phone and the Mac give the keys to a modal page themselves: only a lock shown in place needs them from here.
    private static LockPage? modalLock() => null;
    private static SpixiContentPage? keysBelongTo(PreloadOp? shown, PreloadOp? staging) => staging == null ? shown?.target : null;
#endif

    internal static void syncKeyCover(bool again = false)
    {
        if (!MainThread.IsMainThread) { MainThread.BeginInvokeOnMainThread(() => syncKeyCover(again)); return; }
        try
        {
            PreloadOp? shown, staging;
            lock (preloadLock) { shown = modalOverlayOp; staging = activePreload?.modalMode == true ? activePreload : null; }
            LockPage? modal = modalLock();
            if (staging != null && staging.target == modal) staging = null;   // it left its stage and is on the screen
            SpixiContentPage? owner = keysBelongTo(shown, staging);
            bool covered = LockGuardRules.keysCovered(shown != null || modal != null, staging != null, lockCoverWaits()), whole = true;
            HashSet<object> keep = new HashSet<object>(ReferenceEqualityComparer.Instance);
            List<Grid> grids = !covered ? new List<Grid>()
                : privacyShields.Select(s => s.grid).Concat(new[] { staging?.hostGrid, shown?.hostGrid }.OfType<Grid>())
                    .Concat(modal == null ? new List<Grid>() : pagesOnScreen(rootNavigation!).Where(p => p != modal || staging != null).Select(p => (p as ContentPage)?.Content).OfType<Grid>())
                    .Distinct().ToList();
            View? top = staging?.stage ?? (modal == null ? shown?.stage : null);   // a lock over a shown one covers that one too
            foreach (VisualElement child in grids.SelectMany(g => g.Children).OfType<VisualElement>().ToList())
            {
                if (child == top || privacyShields.Exists(s => s.view == child)) continue;
                try { coverKeysOf(child, keep); }
                catch (Exception ex) { whole = false; Logging.warn("syncKeyCover: a view was not covered (" + ex.GetType().Name + ")"); }
            }
            foreach (object view in keyCoverHeld.Keys.Where(v => whole && !keep.Contains(v)).ToList())   // not whole: free nothing while a lock is up
            {
                try { keyCoverHeld[view](); } catch (Exception) { }   // the view may be gone with its page
                keyCoverHeld.Remove(view);
            }
            if (covered || owner != null)
            {
                // Last cover first: it lies over the top page, and on a modal page MAUI lets the focus go nowhere else.
                moveFocus(Enumerable.Reverse(grids), owner, keep, again);
                return;
            }
            Action? back = keyCoverBack;
            keyCoverBack = null;
            // a lock on the modal stack has the focus: nothing below it may take it
            if (rootNavigation?.ModalStack.LastOrDefault() is not LockPage) back?.Invoke();
        }
        catch (Exception ex)
        {
            Logging.error("syncKeyCover failed (" + ex.GetType().Name + ")");
        }
    }

    /** Hold one native view: `cover` changes it and returns the way back. A view that is held already is only kept. */
    private static void holdKeys(object view, HashSet<object> keep, Func<Action> cover)
    {
        keep.Add(view);
        if (!keyCoverHeld.ContainsKey(view)) keyCoverHeld[view] = cover();
    }

#if WINDOWS
    private static void coverKeysOf(VisualElement covered, HashSet<object> keep)
    {
        if (covered.Handler?.PlatformView is Microsoft.UI.Xaml.UIElement root) coverTree(root, focusedIn(root), keep);
    }

    private static object? focusedIn(Microsoft.UI.Xaml.UIElement root) => root.XamlRoot == null ? null : Microsoft.UI.Xaml.Input.FocusManager.GetFocusedElement(root.XamlRoot);

    private static void coverTree(Microsoft.UI.Xaml.DependencyObject at, object? focused, HashSet<object> keep)
    {
        if (at is Microsoft.UI.Xaml.UIElement el && (el.IsTabStop || keyCoverHeld.ContainsKey(el)))
        {
            holdKeys(el, keep, () => { el.IsTabStop = false; return () => el.IsTabStop = true; });
            if (keyCoverBack == null && el.Equals(focused)) keyCoverBack = () => el.Focus(Microsoft.UI.Xaml.FocusState.Programmatic);
        }
        for (int i = 0; i < Microsoft.UI.Xaml.Media.VisualTreeHelper.GetChildrenCount(at); i++)
            coverTree(Microsoft.UI.Xaml.Media.VisualTreeHelper.GetChild(at, i), focused, keep);
    }

    /** The owner's WebView2 takes the focus. With no lock to type in yet the host panel does: IsTabStop = false alone does not take the
     *  focus from the page that has it. */
    private static void moveFocus(IEnumerable<Grid> hosts, SpixiContentPage? owner, HashSet<object> keep, bool again)
    {
        if (owner?._webView?.Handler?.PlatformView is Microsoft.UI.Xaml.UIElement web)
        {
            // An alert over the lock lies in a popup and has the keys; WinUI gives them back when it closes.
            if (again && web.XamlRoot != null && Microsoft.UI.Xaml.Media.VisualTreeHelper.GetOpenPopupsForXamlRoot(web.XamlRoot).Count > 0) return;
            var rest = again && web.Equals(focusedIn(web)) ? (owner._webView.Parent as VisualElement)?.Handler?.PlatformView as Microsoft.UI.Xaml.UIElement : null;
            if (rest != null) { rest.IsTabStop = true; rest.Focus(Microsoft.UI.Xaml.FocusState.Programmatic); }   // the panel of the same lock page
            bool taken = web.Focus(Microsoft.UI.Xaml.FocusState.Programmatic);
            if (rest != null) rest.IsTabStop = false;
            if (taken) return;
        }
        foreach (Grid host in hosts)
        {
            if (host.Handler?.PlatformView is not Microsoft.UI.Xaml.UIElement panel) continue;
            holdKeys(panel, keep, () => { panel.IsTabStop = true; return () => panel.IsTabStop = false; });
            if (panel.Focus(Microsoft.UI.Xaml.FocusState.Programmatic)) return;   // false: a page that is gone already
        }
        Logging.warn("syncKeyCover: no view took the focus");
    }
#else
#if ANDROID
    private static void coverKeysOf(VisualElement covered, HashSet<object> keep)
    {
        if (covered.Handler?.PlatformView is Android.Views.View root) coverTree(root, true, keep);
    }

    private static void coverTree(Android.Views.View v, bool root, HashSet<object> keep)
    {
        if (root || v.Focusable || keyCoverHeld.ContainsKey(v))
        {
            holdKeys(v, keep, () =>
            {
                (bool focusable, bool touch, Android.Views.ImportantForAccessibility reads) = (v.Focusable, v.FocusableInTouchMode, v.ImportantForAccessibility);
                if (keyCoverBack == null && v.IsFocused) keyCoverBack = () => v.RequestFocus();
                v.ImportantForAccessibility = Android.Views.ImportantForAccessibility.NoHideDescendants;
                v.Focusable = false;
                return () => { v.ImportantForAccessibility = reads; v.Focusable = focusable; v.FocusableInTouchMode = touch; };
            });
        }
        for (int i = 0; v is Android.Views.ViewGroup group && i < group.ChildCount; i++)
            if (group.GetChildAt(i) is Android.Views.View child) coverTree(child, false, keep);
    }
#else
    private static void coverKeysOf(VisualElement covered, HashSet<object> keep)
    {
        if (covered.Handler?.PlatformView is not UIKit.UIView root) return;
        holdKeys(root, keep, () =>
        {
            bool hidden = root.AccessibilityElementsHidden;
            root.AccessibilityElementsHidden = true;
            return () => root.AccessibilityElementsHidden = hidden;
        });
        UIKit.UIView_UITextField.EndEditing(root, true);   // an extension method of UIKit: in full, so no platform needs its using
    }
#endif
    /** The covered page lost the focus already. The lock's page takes it, with no field focused in it: no soft keyboard opens. */
    private static void moveFocus(IEnumerable<Grid> hosts, SpixiContentPage? owner, HashSet<object> keep, bool again) => owner?._webView?.Focus();
#endif
}
