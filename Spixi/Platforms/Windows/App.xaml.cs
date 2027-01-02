using Microsoft.Extensions.DependencyInjection;
using Microsoft.Maui;
using Microsoft.Maui.Hosting;
using Microsoft.Maui.LifecycleEvents;
using Microsoft.UI;
using Microsoft.UI.Windowing;
using Microsoft.UI.Xaml;
using Microsoft.Windows.AppLifecycle;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Diagnostics;
using System.IO;
using Windows.Graphics;

// To learn more about WinUI, the WinUI project structure,
// and more about our project templates, see: http://aka.ms/winui-project-info.

namespace Spixi.WinUI;

/// <summary>
/// Provides application-specific behavior to supplement the default Application class.
/// </summary>
public partial class App : MauiWinUIApplication
{
    // Sizes that do not depend on the DPI; they are scaled by the DPI of the window below. Sizes in real pixels would give a window that is too large
    // on a small screen and too small on a dense one.
    const int DefaultWidthDip = 1000;
    const int DefaultHeightDip = 700;
    // The narrowest width at which the list rows and the message field still work. Below 700 the window has one pane in any case.
    const int MinWidthDip = 384;
    const int MinHeightDip = 360;

    [System.Runtime.InteropServices.DllImport("user32.dll")]
    private static extern uint GetDpiForWindow(IntPtr hwnd);

    /// <summary>
    /// Initializes the singleton application object.  This is the first line of authored code
    /// executed, and as such is the logical equivalent of main() or WinMain().
    /// </summary>
    public App()
	{
        var singleInstance = AppInstance.FindOrRegisterForKey(AppEdition.WindowsInstanceKey);
        if (!singleInstance.IsCurrent)
        {
            var currentInstance = AppInstance.GetCurrent();
            var args = currentInstance.GetActivatedEventArgs();
            singleInstance.RedirectActivationToAsync(args).GetAwaiter().GetResult();

            Process.GetCurrentProcess().Kill();
            return;
        }

        singleInstance.Activated += OnAppInstanceActivated;

        InitializeComponent();

        /* An exception on the UI thread comes to THIS event on Windows and not to AppDomain.UnhandledException. The log gets the type, the HRESULT
         * and the first frame (type and method), never the message: it can hold a path or an address. Handled stays false: the app still ends. */
        UnhandledException += (sender, e) =>
        {
            try
            {
                Exception? ex = e.Exception;
                string frame = "-";
                var f = ex != null ? new StackTrace(ex, false).GetFrame(0)?.GetMethod() : null;
                if (f != null)
                {
                    frame = (f.DeclaringType?.FullName ?? "?") + "." + f.Name;
                }
                IXICore.Meta.Logging.error("[CRASH] winui " + (ex?.GetType().FullName ?? "null")
                    + " hr=0x" + (ex?.HResult ?? 0).ToString("X8")
                    + " inner=" + (ex?.InnerException?.GetType().FullName ?? "-")
                    + " at " + frame);
                IXICore.Meta.Logging.flush();
            }
            catch
            {
            }
        };

        Microsoft.Maui.Handlers.WindowHandler.Mapper.AppendToMapping(nameof(IWindow), (handler, view) =>
        {
            var mauiWindow = handler.VirtualView;
            var nativeWindow = handler.PlatformView;
            nativeWindow.Activate();
            IntPtr windowHandle = WinRT.Interop.WindowNative.GetWindowHandle(nativeWindow);
            WindowId windowId = Microsoft.UI.Win32Interop.GetWindowIdFromWindow(windowHandle);
            AppWindow appWindow = Microsoft.UI.Windowing.AppWindow.GetFromWindowId(windowId);

            // The size of the window: scaled by the DPI, with a minimum that Windows enforces, and the last size again.
            double scale = GetDpiForWindow(windowHandle) / 96.0;
            if (scale <= 0)
            {
                scale = 1.0;
            }
            int minW = (int)(MinWidthDip * scale);
            int minH = (int)(MinHeightDip * scale);

            var workArea = DisplayArea.GetFromWindowId(windowId, DisplayAreaFallback.Nearest).WorkArea;

            // Restore the last window size (physical px), clamped to the work area;
            // first run = DPI-scaled default, centred.
            int width = 0, height = 0;
            try
            {
                width = Microsoft.Maui.Storage.Preferences.Default.Get("windowWidth", 0);
                height = Microsoft.Maui.Storage.Preferences.Default.Get("windowHeight", 0);
            }
            catch
            {
                // Preferences unavailable this early on some configs → default size.
            }
            // A stored size below the minimum counts as none: a minimized window can have reported it.
            bool firstRun = width < minW || height < minH;
            bool wasMaximized = false;
            try
            {
                wasMaximized = Microsoft.Maui.Storage.Preferences.Default.Get("windowMaximized", false);
            }
            catch
            {
                // Preferences unavailable this early → open restored.
            }
            if (firstRun)
            {
                width = (int)(DefaultWidthDip * scale);
                height = (int)(DefaultHeightDip * scale);
            }
            width = Math.Max(Math.Min(width, workArea.Width), minW);
            height = Math.Max(Math.Min(height, workArea.Height), minH);
            appWindow.Resize(new SizeInt32(width, height));
            if (firstRun)
            {
                appWindow.Move(new Windows.Graphics.PointInt32(
                    workArea.X + (workArea.Width - width) / 2,
                    workArea.Y + (workArea.Height - height) / 2));
            }

            // Windows itself keeps the minimum DURING the drag: no code here has to set a size back.
            if (appWindow.Presenter is OverlappedPresenter presenter)
            {
                presenter.PreferredMinimumWidth = minW;
                presenter.PreferredMinimumHeight = minH;
                if (wasMaximized)
                {
                    // The size above stays the one for "restore".
                    presenter.Maximize();
                }
            }

            // Store the size for the next start, ONLY in the state Restored. A MINIMIZED window reports the size of its caption, and a MAXIMIZED one
            // the work area. Maximized is a flag of its own; Minimized changes nothing.
            int lastSavedW = width, lastSavedH = height;
            bool lastSavedMax = wasMaximized;
            appWindow.Changed += (sender, args) =>
            {
                if (!args.DidSizeChange && !args.DidPresenterChange)
                {
                    return;
                }
                if (appWindow.Presenter is not OverlappedPresenter op)
                {
                    return;
                }
                try
                {
                    if (op.State == OverlappedPresenterState.Maximized)
                    {
                        if (!lastSavedMax)
                        {
                            lastSavedMax = true;
                            Microsoft.Maui.Storage.Preferences.Default.Set("windowMaximized", true);
                        }
                        return;
                    }
                    if (op.State != OverlappedPresenterState.Restored)
                    {
                        return;   // Minimized: keep the last restored size and the flag
                    }
                    if (lastSavedMax)
                    {
                        lastSavedMax = false;
                        Microsoft.Maui.Storage.Preferences.Default.Set("windowMaximized", false);
                    }
                    var size = appWindow.Size;
                    if (size.Width < minW || size.Height < minH)
                    {
                        return;   // teardown reports invalid sizes
                    }
                    if (size.Width == lastSavedW && size.Height == lastSavedH)
                    {
                        return;
                    }
                    lastSavedW = size.Width;
                    lastSavedH = size.Height;
                    Microsoft.Maui.Storage.Preferences.Default.Set("windowWidth", size.Width);
                    Microsoft.Maui.Storage.Preferences.Default.Set("windowHeight", size.Height);
                }
                catch
                {
                    // Preferences unavailable during shutdown — size just isn't saved.
                }
            };

        });

        SpixiLocalization.addCustomString("Platform", "Xamarin-WPF");
    }

    protected override MauiApp CreateMauiApp() => MauiProgram.CreateMauiApp();

    protected override void OnLaunched(LaunchActivatedEventArgs args)
    {
        base.OnLaunched(args);
    }

    private void OnAppInstanceActivated(object? sender, AppActivationArguments e)
    {
        Services.GetRequiredService<ILifecycleEventService>().OnAppInstanceActivated(sender, e);
    }
}
