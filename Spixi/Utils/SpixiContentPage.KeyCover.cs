using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using System;
using System.Collections.Generic;
using System.Linq;
using Application = Microsoft.Maui.Controls.Application;
using NavigationPage = Microsoft.Maui.Controls.NavigationPage;

namespace SPIXI;

/* THE KEY COVER. A lock shown in place is a view over live pages. InputTransparent and z-order steer the pointer only; they never move the
 * key focus (MAUI on Windows: InputTransparent = IsHitTestVisible, and IsEnabled does nothing for a WebView2, which is no Control). So
 * while LockGuardRules.keysCovered says so, every view in the covered grids except the lock's own stage and the opaque cover is out of
 * the key focus, and the lock (or, while it still loads, no page) has it:
 *   Windows      — each focusable element: IsTabStop = false (no Tab, no Focus(), no focus on a press). While the lock loads the host
 *                  panel holds the focus, then the lock's WebView2. An accelerator (F12, Ctrl+F) goes to the focused one only.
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

    internal static void syncKeyCover()
    {
        if (!MainThread.IsMainThread) { MainThread.BeginInvokeOnMainThread(syncKeyCover); return; }
        try
        {
            PreloadOp? shown, staging;
            lock (preloadLock) { shown = modalOverlayOp; staging = activePreload?.modalMode == true ? activePreload : null; }
            bool covered = LockGuardRules.keysCovered(shown != null, staging != null, lockCoverWaits()), whole = true;
            HashSet<object> keep = new HashSet<object>(ReferenceEqualityComparer.Instance);
            List<Grid> grids = !covered ? new List<Grid>()
                : privacyShields.Select(s => s.grid).Concat(new[] { staging?.hostGrid, shown?.hostGrid }.OfType<Grid>()).Distinct().ToList();
            View? top = (staging ?? shown)?.stage;   // a lock that stages over a shown one covers that one too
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
            if (covered)
            {
                // Last cover first: it lies over the top page, and on a modal page MAUI lets the focus go nowhere else.
                moveFocus(Enumerable.Reverse(grids), staging == null ? shown?.target : null, keep);
                return;
            }
            Action? back = keyCoverBack;
            keyCoverBack = null;
            // a lock on the modal stack has the focus: nothing below it may take it
            if ((Application.Current?.MainPage as NavigationPage)?.Navigation.ModalStack.LastOrDefault() is not LockPage) back?.Invoke();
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
        if (covered.Handler?.PlatformView is Microsoft.UI.Xaml.UIElement root)
            coverTree(root, root.XamlRoot == null ? null : Microsoft.UI.Xaml.Input.FocusManager.GetFocusedElement(root.XamlRoot), keep);
    }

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

    /** The shown lock's WebView2 takes the focus. With no lock to type in yet the host panel does: IsTabStop = false alone does not take the
     *  focus from the page that has it. */
    private static void moveFocus(IEnumerable<Grid> hosts, SpixiContentPage? shownLock, HashSet<object> keep)
    {
        if ((shownLock?._webView?.Handler?.PlatformView as Microsoft.UI.Xaml.UIElement)?.Focus(Microsoft.UI.Xaml.FocusState.Programmatic) == true) return;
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
    private static void moveFocus(IEnumerable<Grid> hosts, SpixiContentPage? shownLock, HashSet<object> keep) => shownLock?._webView?.Focus();
#endif
}
