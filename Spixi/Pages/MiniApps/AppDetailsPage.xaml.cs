using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.MiniApps;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class AppDetailsPage : SpixiContentPage
    {
        string appId = null;

        // The app that this page shows: the home page highlights its row in the apps tab while this pane is
        // open (HomePage pushes the highlight when the overlay is really presented). A page made from a
        // fetched app has no appId until the install: then the id of the fetched app.
        public string selectedAppId { get { return appId ?? (fetchedApp != null ? fetchedApp.id : null) ?? ""; } }

        MiniApp fetchedApp = null;

        /* The app that this page asks the app moment for (switch SpixiFlags.S17Moments): the INSTALLED app first,
         * because Open always starts the installed app, and its capabilities are the ones to show; else the fetched
         * app info (not installed yet). SMoments answers only an ask whose app id is selectedAppId. */
        public MiniApp? momentApp
        {
            get
            {
                return Node.MiniAppManager?.getApp(selectedAppId) ?? fetchedApp;
            }
        }

        Friend? friendOrGroup = null;

        private bool shouldReloadDetailView = false;

        private string? path = null;

        /* True while a sheet or a modal of the page is open. The page reports that state with
         * ixian:appdetailsoverlay, and Back then goes INTO the page (appDetailsBack) and does not pop this
         * page from under an open modal. When nothing was open, appDetailsBack of the page sends the state
         * again, so an old value here cannot block Back. */
        private bool shellOverlayOpen = false;


        /* `installing` is not read: the page reports what getInstalledApps() says. The parameter stays for
         * the callers that give it by position. */
        public AppDetailsPage(string app_id, string? path = null, bool installing = false)
        {
            InitializeComponent();

            appId = app_id;
            this.path = path;

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "app_details.html");
        }

        public AppDetailsPage(MiniApp app, string? path = null, bool installing = false, Friend? friendOrGroup = null, bool shouldReloadDetailView = false)
        {
            InitializeComponent();

            this.friendOrGroup = friendOrGroup;
            this.shouldReloadDetailView = shouldReloadDetailView;
            fetchedApp = app;
            this.path = path;

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "app_details.html");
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
                onLoad();
            }
            else if (current_url.StartsWith("ixian:appdetailsoverlay:", StringComparison.Ordinal))
            {
                // display state only, no payload (the form of homeoverlay / cdoverlay)
                shellOverlayOpen = current_url.EndsWith(":1", StringComparison.Ordinal);
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                onBack();
            }
            else if (current_url.StartsWith("ixian:install", StringComparison.Ordinal))
            {
                onInstall();
            }
            else if (current_url.StartsWith("ixian:uninstall", StringComparison.Ordinal))
            {
                onUninstall();
            }
            else if (current_url.StartsWith("ixian:details", StringComparison.Ordinal))
            {
                onDetails();
            }
            else if (current_url.StartsWith("ixian:startApp:", StringComparison.Ordinal))
            {
                string appId = current_url.Substring("ixian:startApp:".Length);
                onStartApp(appId);
            }
            else if (current_url.StartsWith("ixian:startAppMulti:", StringComparison.Ordinal))
            {
                string appId = current_url.Substring("ixian:startAppMulti:".Length);
                onStartAppMulti(appId);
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
            // A fresh page document: the mirror of its overlay state starts CLOSED.
            shellOverlayOpen = false;
            MiniApp app = fetchedApp;
            string icon = null;
            if (app == null)
            {
                app = Node.MiniAppManager.getApp(appId);
                icon = Node.MiniAppManager.getAppIconPath(appId);
            }
            else
            {
                appId = app.id;
                icon = app.image;
            }


            if(icon == null)
            {
                icon = "";
            }
            icon = Utils.imageToDataUri(icon);   // a local icon path becomes a data URI; an http icon URL passes through

            var app_list = Node.MiniAppManager.getInstalledApps();
            bool app_installed = app_list.ContainsKey(appId);
            bool app_verified = false;

            Utils.sendUiCommand(this, "init", 
                app.name, 
                icon, app.publisher, 
                app.description, 
                app.version, 
                app.url, 
                Utils.bytesToHumanFormatString(app.contentSize), 
                app.getCapabilitiesAsString(), 
                appId,
                app.hasCapability(MiniAppCapabilities.SingleUser).ToString(),
                app.hasCapability(MiniAppCapabilities.MultiUser).ToString(), 
                /* What getInstalledApps() says, whatever way led here: an app that the user adds a second
                 * time IS installed. `installed` chooses the whole action area of the page: true shows the
                 * Open pill and the Uninstall row, and NO Install bar. So a user who picks a FILE of an app
                 * that is installed already cannot install that package: there is no update action. */
                app_installed.ToString(),
                app_verified.ToString(),
                (true).ToString());

            /* The app moment: the page asks before ixian:install, and before the Open pill of an app that was never
             * opened (app_details.html). Switch OFF = no cap and no push: the page installs or opens at once. */
            if (SpixiFlags.S17Moments)
            {
                Utils.sendUiCommand(this, "setCaps", "moments");
                SMoments.pushTo(this);
            }

            // Execute timer-related functionality immediately
            updateScreen();
        }

        private void onInstall()
        {
            if(fetchedApp == null)
            {
                return;
            }

            Utils.sendUiCommand(this, "showInstalling");
            Task.Run(async () =>
            {
                if (path == null)
                {
                    string? app_name = await Node.MiniAppManager.installFromUrlAsync(fetchedApp);   // awaited; the download has a time limit and a size cap
                    if (app_name != null)
                    {
                        UIHelpers.shouldRefreshApps = true;
                        /* The moment showed the capabilities of the FETCHED app info. When the installed package differs (its id
                           or its capabilities), the app counts as not seen, so that its first open shows the real capabilities. */
                        MiniApp? installed = fetchedApp.id != null ? Node.MiniAppManager.getApp(fetchedApp.id) : null;
                        if (S17MomentRules.installedDiffers(fetchedApp.id, capNames(fetchedApp), installed?.id, capNames(installed)))
                        {
                            SMoments.unmarkApp(fetchedApp.id);
                        }
                        Utils.sendUiCommand(this, "showInstallSuccess");
                    }
                    else
                    {
                        Utils.sendUiCommand(this, "showInstallFailed");
                    }
                }
                else
                {
                    string app_name = Node.MiniAppManager.installFromPath(path);
                    if (app_name != null)
                    {
                        UIHelpers.shouldRefreshApps = true;
                        Utils.sendUiCommand(this, "showInstallSuccess");
                    }
                    else
                    {
                        Utils.sendUiCommand(this, "showInstallFailed");
                    }

                    if (File.Exists(path))
                    {
                        File.Delete(path);
                    }
                }
            });
        }

        private static IEnumerable<string>? capNames(MiniApp? app) => app?.capabilities?.Keys.Select(c => c.ToString());

        private void onUninstall()
        {
            if(Node.MiniAppManager.remove(appId))
            {
                Utils.sendUiCommand(this, "showAppRemoved");
                shouldReloadDetailView = true;
            }
            else
            {
                displaySpixiAlert(SpixiLocalization._SL("app-details-dialog-title"), SpixiLocalization._SL("app-details-dialog-removefailed-text"), SpixiLocalization._SL("global-dialog-ok"));
                popPageAsync();
            }
            UIHelpers.shouldRefreshApps = true;
        }

        private void onDetails()
        {
            MiniApp app = Node.MiniAppManager.getApp(appId);
            if (app == null)
            {
                return;
            }

            app.image = Node.MiniAppManager.getAppIconPath(appId);

            // replaces: this — this details overlay closes only after the new one is visible.
            pushPageLoaded(new AppDetailsPage(app, null, false, friendOrGroup, true), replaces: this);
}

        // Executed every second
        public override void updateScreen()
        {

        }

        private void onBack()
        {
            popPageAsync();
            if (shouldReloadDetailView)
            {
                reloadDetailView();
            }
        }

        /* HomePage asks this BEFORE closeTopOverlay: on a phone this page is an overlay of HomePage and never
         * gets OnBackButtonPressed itself. The same test as in OnBackButtonPressed. */
        public override bool routeShellBack()
        {
            if (shellOverlayOpen && pageLoaded)
            {
                Utils.sendUiCommand(this, "appDetailsBack");
                return true;
            }
            return false;
        }

        protected override bool OnBackButtonPressed()
        {
            // An open sheet or modal of the page takes Back before the page pops (the test of routeShellBack).
            if (shellOverlayOpen && pageLoaded)
            {
                Utils.sendUiCommand(this, "appDetailsBack");
                return true;
            }
            onBack();

            return true;
        }

        public void onStartApp(string appId)
        {
            MiniAppPage miniAppPage = new MiniAppPage(appId, IxianHandler.getWalletStorage().getPrimaryAddress(), null, Node.MiniAppManager.getAppEntryPoint(appId));
            miniAppPage.accepted = true;
            Node.MiniAppManager.addAppPage(miniAppPage);

            MainThread.BeginInvokeOnMainThread(() =>
            {
                hostNav.PushAsync(miniAppPage, Config.defaultXamarinAnimations);   // on the root navigation
            });
        }

        private void onStartAppMulti(string appId)
        {
            if (friendOrGroup != null)
            {
                onJoinApp(appId, friendOrGroup);
                return;
            }

            // The multi-user start uses the contact picker of the home page (the one of group creation): this
            // page has no contact list. The home page answers with ixian:startappwith:<appId>:|<addr>…
            // (HomePage.onStartAppWith). Hand off FIRST, close SECOND: the pick request is queued before the
            // teardown of this overlay starts. The close shows what is behind this pane; home.pickAppTargets
            // puts the home page on the APPS tab before it opens the picker, so the flow never ends on the
            // chats list: keep that step of home.html. popPageAsync is safe for a double tap.
            HomePage? home = HomePage.InstanceOrNull();
            if (home != null)
            {
                MainThread.BeginInvokeOnMainThread(() =>
                {
                    home.pickAppTargets(appId);   // the picker must exist before this page can go
                    popPageAsync();               // closes this overlay or page
                });
                return;
            }

            /* No live home page: possible only after HomePage.stop() with this overlay still open, never in a
             * normal session. The tap then does nothing that the user sees (the page stays, Back works), and
             * one line is logged. The app id is text from the WebView, and ixian.log can be shared: the id is
             * printed only in a bounded safe form (1 to 64 characters of A–Z a–z 0–9 . _ -), else its length. */
            bool idIsSafe = appId != null && appId.Length > 0 && appId.Length <= 64;
            if (idIsSafe)
            {
                foreach (char ch in appId)
                {
                    if (!((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9')
                        || ch == '.' || ch == '_' || ch == '-'))
                    {
                        idIsSafe = false;
                        break;
                    }
                }
            }
            Logging.error("onStartAppMulti: no live home shell to pick app targets for app "
                + (idIsSafe ? appId : "(unprintable id of " + (appId == null ? 0 : appId.Length) + " chars)")
                + " — launch not started.");
        }

        public byte[] onJoinApp(string appId, Friend friendOrGroup)
        {
            MiniAppPage miniAppPage = new MiniAppPage(appId, IxianHandler.getWalletStorage().getPrimaryAddress(), friendOrGroup, Node.MiniAppManager.getAppEntryPoint(appId));
            miniAppPage.accepted = true;
            Node.MiniAppManager.addAppPage(miniAppPage);

            MainThread.BeginInvokeOnMainThread(async () =>
            {
                await Task.Delay(200); // WinUI Crash fix
                await hostNav.PushAsync(miniAppPage, Config.defaultXamarinAnimations);   // on the root navigation
            });

            return miniAppPage.sessionId;
        }
        private void reloadDetailView()
        {
            Page page = Application.Current.MainPage.Navigation.NavigationStack.Last();
            if (page != null && page is HomePage)
            {
                ((HomePage)page).removeDetailContent();
            }
        }
    }
}