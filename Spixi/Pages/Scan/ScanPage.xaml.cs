using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using SPIXI.Lang;
using System;
using System.Web;

namespace SPIXI;

[XamlCompilation(XamlCompilationOptions.Compile)]
public partial class ScanPage : SpixiContentPage
{
    public event EventHandler<SPIXI.EventArgs<string>>? scanSucceeded = null;

    private bool allowScanning = true;

    /* The ONE WebView that may get the camera, by IDENTITY: registered here, in the only constructor, right after
     * InitializeComponent made it. The capture gates (Android: WebViewRenderer.OnPermissionRequest, which also asks
     * for the "scan" marker; iOS: MediaCaptureUIDelegate) grant only when the WebView that asks IS this object, so
     * a marker on another WebView is refused. The newest ScanPage wins: an older one under it (a double tap) is
     * refused the camera. Weak: a closed scan page does not stay alive through this field. Main thread only. */
    private static WeakReference<WebView>? scanWebView;

    internal static bool isScanWebView(object? view)
    {
        return view != null && scanWebView != null && scanWebView.TryGetTarget(out WebView? w) && ReferenceEquals(w, view);
    }

    public ScanPage()
	{
		InitializeComponent();
        scanWebView = new WeakReference<WebView>(webView);
        NavigationPage.SetHasNavigationBar(this, false);

        loadPage(webView, "scan.html");
    }

    private void onNavigated(object sender, WebNavigatedEventArgs e)
    {
        // Deprecated due to WPF, use onLoad
    }

    private void onLoad()
    {
#if MACCATALYST
        if (MacScanFlags.NativeScan && !macScanAsked)
        {
            macScanAsked = true;   // one native view per page
            Spixi.SMacQrScanner.show(macScanHost, onMacScan, why => IXICore.Meta.Logging.warn("[MACSCAN] " + why));
        }
#endif
    }

#if MACCATALYST
    private bool macScanAsked = false;
    private bool macClosed = false;

    /** This page's native view while the page is the one the user sees, else null: it is closed or covered, a modal (a ring,
     *  the lock) is up, or the app lock is on its way. */
    private UIKit.UIView? macScanHost()
    {
        bool front = !macClosed && Navigation.ModalStack.Count == 0
            && System.Linq.Enumerable.LastOrDefault(Navigation.NavigationStack) == this
            && (Application.Current as global::Spixi.App)?.isAppLockActive != true;
        return front ? Handler?.PlatformView as UIKit.UIView : null;
    }

    /** null = the close button. */
    private void onMacScan(string? text)
    {
        if (text == null)
        {
            OnBackButtonPressed();
            return;
        }
        try
        {
            processQRResult(text);
        }
        catch (Exception ex)
        {
            IXICore.Meta.Logging.warn("Exception while processing a scan result: " + ex.GetType().Name);
        }
    }
#endif

    private void onNavigating(object sender, WebNavigatingEventArgs e)
    {
        string current_url = HttpUtility.UrlDecode(e.Url);
        // Cancel first. A throw in a branch must not leave an ixian: navigation for the WebView to load.
        e.Cancel = true;

        if (onNavigatingGlobal(current_url))
        {
            e.Cancel = true;
            return;
        }

        if (current_url.Equals("ixian:onload", StringComparison.Ordinal))
        {
            onLoad();
        }
        else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
        {
            OnBackButtonPressed();
        }
        else if (current_url.Equals("ixian:error", StringComparison.Ordinal))
        {
            displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
        }
        else if (current_url.StartsWith("ixian:qrresult:", StringComparison.Ordinal))
        {
            // Anchored: a URL that only CONTAINS the verb does not match. All after the prefix is the
            // payload; a URL that IS the prefix gives an empty payload to processQRResult.
            try
            {
                processQRResult(current_url.Substring("ixian:qrresult:".Length));
            }
            catch (Exception ex)
            {
                IXICore.Meta.Logging.warn("Exception while processing a scan result: " + ex.GetType().Name);
            }
            e.Cancel = true;
            return;
        }
        else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
        {
#if ANDROID
            /* Android gives the camera to THIS WebView, whatever it shows. Android loads the page through
             * LoadDataWithBaseURL (no navigation event, at a reload too), and the page navigates only to ixian: verbs
             * (html5-qrcode navigates nowhere), so a file: navigation here is never ours (a local download, for
             * example): refused. iOS, Mac and Windows load the page AS a file: navigation and grant the camera by
             * their own rule, so they keep the branch below. */
            IXICore.Meta.Logging.warn("ScanPage: a file navigation was refused");
            e.Cancel = true;
            return;
#else
            // allow normal navigation only for local files
            e.Cancel = false;
            return;
#endif
        }
        e.Cancel = true;

    }

    public void processQRResult(string text)
    {
        if (!allowScanning)
            return;

        string wal = text;
        if (scanSucceeded != null)
        {
            allowScanning = false;
            OnBackButtonPressed();
            scanSucceeded(this, new SPIXI.EventArgs<string>(wal));
        }
    }

    protected override bool OnBackButtonPressed()
    {
#if MACCATALYST
        macClosed = true;
#endif
        popPageAsync();
        GC.Collect();
        return true;
    }

}