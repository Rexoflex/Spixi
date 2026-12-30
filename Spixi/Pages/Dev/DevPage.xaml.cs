using IXICore.Meta;                                   // Logging
using Microsoft.Maui.ApplicationModel.DataTransfer;   // Share.RequestAsync (the share sheet for the log)
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Storage;                         // Preferences (the dev-mode test of Send log)
using SPIXI.Meta;
using System;
using System.IO;
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class DevPage : SpixiContentPage
    {
        public DevPage()
        {
            InitializeComponent();

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "dev.html");
        }

        public override void recalculateLayout()
        {
            ForceLayout();
        }

        protected override void OnAppearing()
        {
            base.OnAppearing();

            onLoad();
        }


        protected override void OnDisappearing()
        {
            webView = null;
            base.OnDisappearing();
        }

        /* The developer verbs and pushes: DevPage.Dev.cs (SPIXI_DEV_COEXIST). A store build has no body for the two, so the
         * compiler removes the calls. */
        partial void onNavigatingDev(string current_url);
        partial void onLoadDev();

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            e.Cancel = true;

            if (onNavigatingGlobal(current_url))
            {
                return;
            }

            onNavigatingDev(current_url);   // no developer verb starts like a verb of the chain below

            if (current_url.StartsWith("ixian:onload", StringComparison.Ordinal))
            {
                onLoad();
            }
            else if (current_url.Equals("ixian:sendlog", StringComparison.Ordinal))
            {
                // Send the log. Phones and the Mac: the system share sheet with the file. Windows: a
                // "Save as" dialog. C# names every path itself: nothing from the WebView reaches the
                // file system. Refused unless dev mode is on (onSendLog).
                onSendLog();
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                onBack();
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
            // Declare the sendlog verb BEFORE the log comes: dev.html builds its screen again with the
            // Send button when the cap arrives.
            Utils.sendUiCommand(this, "setCaps", "sendlog");
            onLoadDev();

            string srcLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log");
            string destLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log.tmp");
            /* onLoad runs at EVERY OnAppearing (also at the return from a call over this page). A file error here
             * (the log is locked or rotates) must not be an exception on the UI thread: log its type only, and
             * show no log. */
            string logContents = "";
            try
            {
                if (File.Exists(destLogPath))
                {
                    File.Delete(destLogPath);
                }

                File.Copy(srcLogPath, destLogPath);
                logContents = File.ReadAllText(destLogPath);
                File.Delete(destLogPath);
            }
            catch (Exception ex)
            {
                Logging.warn("DevPage: log read failed: " + ex.GetType().Name);
            }

            Utils.sendUiCommand(this, "setLog", logContents);
            // Execute timer-related functionality immediately
            updateScreen();
        }

        private bool logBusy = false;   // UI thread only: one zip at a time, because its name is fixed

        // Share or save the log, every part of it in one zip (LogParts). C# names the file; it is made new for
        // each send and is not deleted while a share runs: the sheet reads it async.
        private async void onSendLog()
        {
            bool mine = false;   // this tap set logBusy
            try
            {
                /* The log leaves the device ONLY from dev mode. `ixian:dev` opens this page with no dev-mode test, and the
                 * gate of ten taps is in the home page, so C# asks its own record of that gate (the "devMode" preference,
                 * which HomePage writes at ixian:enableDevMode / ixian:disableDevMode) before any copy. */
                if (!S15SecRules.devLogExportAllowed(Preferences.Default.Get("devMode", false)))
                {
                    Logging.warn("DevPage: sendlog refused, dev mode is off");
                    return;
                }
                if (logBusy) return;
                logBusy = mine = true;
                string? shareLogPath = await Task.Run(() => LogParts.zip(Config.spixiUserFolder, (name, why) => Logging.warn("DevPage: " + name + " is not in the zip: " + why)));
                if (shareLogPath == null) return;   // each part has its line in the log
#if MACCATALYST
                if (MacShareFlags.NoItemsHandler)
                {
                    await Spixi.SFileOperations.share(shareLogPath, "Spixi log");
                    return;
                }
#endif
#if WINDOWS
                /* Desktop: SAVE, not share. The user picks the place in the "Save as" dialog of
                 * SFileOperations.saveAs (the one Windows save helper of the app; the backup and the photo Save use
                 * it), never a silent copy into Downloads. Saved: the dialog was the confirmation; a cancel says
                 * nothing; a failure keeps the toast and the type-only warning of saveAs. */
                await Spixi.SFileOperations.saveAs(shareLogPath);
#else
                await Share.RequestAsync(new ShareFileRequest
                {
                    Title = "Spixi log",
                    File = new ShareFile(shareLogPath)
                });
#endif
            }
            catch (Exception e)
            {
                Logging.error("Exception in onSendLog: " + e.GetType().Name);
            }
            finally
            {
                if (mine) logBusy = false;
            }
        }

        // Executed every second
        public override void updateScreen()
        {

        }

        private void onBack()
        {
            Navigation.PopModalAsync();
        }

        protected override bool OnBackButtonPressed()
        {
            onBack();

            return true;
        }
    }
}