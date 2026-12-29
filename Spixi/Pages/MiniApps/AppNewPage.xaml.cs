using IXICore.Meta;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Spixi;
using SPIXI.Interfaces;
using SPIXI.Meta;
using SPIXI.MiniApps;
using System;
using System.IO;
using System.Linq;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class AppNewPage : SpixiContentPage
    {
        public AppNewPage()
        {
            InitializeComponent();

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "app_new.html");
        }

        /* A measuring instrument for the opening of this screen (log lines [CDPERF] appnew, fixed words and
         * integers): the three stamps that the chat also has (constructor → onload → present), and on Android
         * the frame probe for the 600 ms after the present. It goes when the other [CDPERF] lines go. */
        private readonly System.Diagnostics.Stopwatch openClock = System.Diagnostics.Stopwatch.StartNew();
        private static void cdperf(string what, string detail = "")
        {
            IXICore.Meta.Logging.info("[CDPERF] appnew " + what + (detail.Length > 0 ? " " + detail : ""));
        }
        protected internal override void onPreloadPresented()
        {
            cdperf("present", "t=" + openClock.ElapsedMilliseconds);
#if ANDROID
            try { SingleChatPage.CdperfFrameProbe.start(openClock, "appnew"); }
            catch (Exception ex) { Logging.warn("[CDPERF] appnew frame probe failed to start: " + ex.Message); }
#endif
        }

        public override void recalculateLayout()
        {
            ForceLayout();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();
        }


        protected override void OnDisappearing()
        {
            webView = null;
            base.OnDisappearing();
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            e.Cancel = true;

            if (onNavigatingGlobal(current_url))
            {
                return;
            }

            if (current_url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                cdperf("onload", "t=" + openClock.ElapsedMilliseconds);
                onLoad();
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                onBack();
            }
            else if (current_url.Equals("ixian:quickscan", StringComparison.Ordinal))
            {
                quickScan();
            }
            else if (current_url.Contains("ixian:qrresult:"))
            {
                string[] split = current_url.Split(new string[] { "ixian:qrresult:" }, StringSplitOptions.None);
                string result = split[1];
                processQRResult(result);
                e.Cancel = true;
                return;
            }
            else if (current_url.StartsWith("ixian:fetch:"))
            {
                string url = current_url.Substring("ixian:fetch:".Length);
                onFetch(url);
            }
            else if (current_url.StartsWith("ixian:selectAppFile"))
            {
                onSelectAppFile();
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {
            // Execute timer-related functionality immediately
            updateScreen();
        }

        // Executed every second
        public override void updateScreen()
        {

        }

        public async void quickScan()
        {
            var scanPage = new ScanPage();
            scanPage.scanSucceeded += HandleScanSucceeded;
            await hostNav.PushAsync(scanPage, Config.defaultXamarinAnimations);   // on the root navigation
        }

        private void HandleScanSucceeded(object sender, SPIXI.EventArgs<string> e)
        {
            string mini_app_install_url = e.Value;
            processQRResult(mini_app_install_url);
        }

        public void processQRResult(string result)
        {
            if (result.Contains(":ixi"))
            {
                string[] split = result.Split(new string[] { ":ixi" }, StringSplitOptions.None);
                if (split.Count() < 1)
                    return;
                string appUrl = split[0];
                Utils.sendUiCommand(this, "setScannedData", appUrl);
            }
            else
            {
                string appUrl = result;
                // TODO: enter exact Ixian address length
                if (appUrl.Length > 20 && appUrl.Length < 128)
                    Utils.sendUiCommand(this, "setScannedData", appUrl);
            }

        }

        private async void onSelectAppFile()
        {
            var (outcome, picked) = await pickAppFileCore();
            if (outcome == PickAppOutcome.Cancelled)
            {
                // The picker was dismissed: that changes nothing. It is no answer about a link, so the
                // screen must not show one.
                return;
            }
            if (picked == null)
            {
                Utils.sendUiCommand(this, "showUrlError");
                return;
            }
            // replaces: this — this page closes only after the details screen is visible.
            pushPageLoaded(new AppDetailsPage(picked.app, picked.filepath, true), replaces: this);
        }

        /* "Add an app" has two hosts: this page, and the home page, which shows the same screen in its own
         * WebView. So the work (fetch, temp file, parse) is in the static methods below, and each host shows the
         * result in its own way (the same form as ContactNewPage.addContactCore and BackupPage.backupAccount). */
        public sealed class PickedApp
        {
            public MiniApp app = null!;
            public string? filepath = null;
        }

        /// <summary>The fetch, and WHY it failed (a fixed reason name for `showUrlError(reason)`).</summary>
        public static async System.Threading.Tasks.Task<(MiniApp? app, string reason)> fetchAppCoreWithReason(string url)
        {
            var (app, failure) = await Node.MiniAppManager.fetchWithReason(url);
            if (app == null)
            {
                return (null, MiniAppManager.fetchFailureName(failure));
            }
            app.url = url;
            return (app, "");
        }

        /* A dismissed picker is not a failure: the hosts show nothing for Cancelled and an error for Failed.
         * ONLY a null from the picker is a dismiss. A throw is a real read failure, and the user is told.
         * The temp file is deleted on the failure paths. */
        public enum PickAppOutcome { Picked, Cancelled, Failed }

        public static async System.Threading.Tasks.Task<(PickAppOutcome outcome, PickedApp? picked)> pickAppFileCore()
        {
            string name = "";
            byte[]? _data = null;
            try
            {
                SpixiImageData fileData = await SFilePicker.PickFileAsync();
                if (fileData == null)
                {
                    return (PickAppOutcome.Cancelled, null);   // the picker was dismissed
                }

                var stream = fileData.stream;
                _data = new byte[stream.Length];
                stream.Read(_data, 0, (int)stream.Length);
                name = fileData.name;
            }
            catch (Exception ex)
            {
                // The type name only: it cannot carry a file name or a payload.
                Logging.error("pickAppFileCore: " + ex.GetType().Name);
                return (PickAppOutcome.Failed, null);
            }

            if (_data == null)
            {
                return (PickAppOutcome.Failed, null);
            }

            /* The picked name is free text of the document provider on Android, so it must not build a path.
             * Switch ON: C# names its own temp file (AuditRules.packageTempName, as installFromUrlAsync does).
             * Switch OFF: the old path from the name. */
            string filepath = SpixiFlags.SafePick
                ? Path.Combine(Node.MiniAppManager.tmpPath, AuditRules.packageTempName())
                : Path.Combine(Node.MiniAppManager.tmpPath, name + ".tmp");
            try
            {
                File.WriteAllBytes(filepath, _data);
                MiniApp app = Node.MiniAppManager.extractAppInfo(filepath);
                if (app != null)
                {
                    return (PickAppOutcome.Picked, new PickedApp { app = app, filepath = filepath });
                }
                if (File.Exists(filepath))
                {
                    File.Delete(filepath);
                }
                return (PickAppOutcome.Failed, null);   // a file was chosen; it is not an app
            }
            catch (Exception ex)
            {
                Logging.error("Exception caught in process: {0}", ex);
                if (File.Exists(filepath))
                {
                    File.Delete(filepath);
                }
                return (PickAppOutcome.Failed, null);
            }
        }

        private async void onFetch(string url)
        {
            var (app, reason) = await fetchAppCoreWithReason(url);
            if (app == null)
            {
                Utils.sendUiCommand(this, "showUrlError", reason);   // with the reason
                return;
            }

            // replaces: this (see onSelectAppFile).
            pushPageLoaded(new AppDetailsPage(app, null, true), replaces: this);
        }

        private void onBack()
        {
            popPageAsync();
        }

        protected override bool OnBackButtonPressed()
        {
            onBack();

            return true;
        }
    }
}