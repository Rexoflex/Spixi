using IXICore.Meta;                                   // #321: Logging (sendlog failure path)
using Microsoft.Maui.ApplicationModel.DataTransfer;   // #321: Share.RequestAsync (log share sheet)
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
                // #321 (R5 parity, Damir 2026-08-10): legacy dev mode could SEND the
                // log. Mobile/Catalyst = OS share sheet with the file attached;
                // Windows = a "Save as" dialog (★ S15 O-19: was a silent write into
                // Downloads). C# names every path itself — nothing WebView-supplied
                // touches the filesystem (§3). ★ S15 O-19: refused unless dev mode is on.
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
            // #321: declare the sendlog verb BEFORE the log lands (dev.html rebuilds
            // its screen with the Send button when the cap arrives; an old shell
            // ignores the unknown push).
            Utils.sendUiCommand(this, "setCaps", "sendlog");
            onLoadDev();

            string srcLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log");
            string destLogPath = Path.Combine(Config.spixiUserFolder, "ixian.log.tmp");
            /* ★ #1153 (#46 r1 C-n3): onLoad runs on EVERY OnAppearing (also the return from a call over this modal). A
             * file error here (the log locked or rotating) was an uncaught exception on the UI thread — a candidate for
             * the Windows UnhandledException break. Log its type only and show no log rather than crash. */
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

        // #321 (R5 parity): share/save the log, every part of it in one zip (LogParts). C# names the file; it is made
        // new per send and never deleted mid-share: the sheet reads it async.
        private async void onSendLog()
        {
            bool mine = false;   // this tap set logBusy
            try
            {
                /* ★ S15 (O-19, #1293): the log leaves the device ONLY from dev mode. `ixian:dev` opens this page with no
                 * dev-mode test and the ten-tap gate lives in the home shell, so C# asks its own record of that gate — the
                 * "devMode" preference HomePage writes on ixian:enableDevMode / ixian:disableDevMode — before any copy. */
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
                /* Desktop dial (Damir 2026-08-10): SAVE, not share. ★ S15 (O-19, #1293): the user picks the destination in
                 * the FileSaver "Save as" dialog — the app's one Windows save helper (SFileOperations.saveAs: share-tolerant
                 * open, the dialog on the UI thread; the backup and the photo Save use it) — never a silent copy into
                 * Downloads. Saved = the dialog was the confirmation (the backup's precedent); a cancel says nothing; a
                 * failure keeps saveAs's own toast and type-only warn. */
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