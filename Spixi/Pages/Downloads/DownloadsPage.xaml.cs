using IXICore.Meta;
using Microsoft.Maui;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Devices;
using Microsoft.Maui.Graphics;
using Spixi;
using System;
using System.IO;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class DownloadsPage : SpixiContentPage
    {

        /* True while a sheet or a dialog of the page is open. The page reports that state with
         * ixian:downloadsoverlay, and Back then goes INTO the page (downloadsBack) and does not pop this
         * page from under an open dialog. When nothing was open, downloadsBack of the page sends the state
         * again, so an old value here cannot block Back. */
        private bool shellOverlayOpen = false;

        /* "Show in Downloads" (chat info): the list row to highlight one time. It is the list's OWN row key, the
         * stored file NAME (addFile carries it), and C# sets it (ContactDetails → SharedItems.downloadsNameOf):
         * never a text from a WebView, never a path. Sent ONE time, after the list (highlightDownload); null = no
         * highlight. */
        private string? highlightName = null;

        /* On DESKTOP the entries of Downloads open this page as a centred DIALOG (at most 600 × 640, a gutter of
         * 24 px) over a native scrim that covers the whole host, so nothing behind it takes a tap. It is still its
         * OWN WebView, only as big as the card (the Windows model of CallPage.winScrim), and the stage stays
         * transparent (ownsStageGround). It closes at a click on the scrim, at the ✕ or Esc of the page (the page
         * sends ixian:back after C# pushed setPresentation('dialog')) and at Back. Phones keep the full-screen
         * page (S9FixRules.downloadsDialog). */
        private readonly bool dialogMode = false;
        private Border? dialogCard = null;
        private static readonly Color dialogScrim = Color.FromRgba(17, 18, 19, 153);   // = tokens.css --surface-scrim rgba(17, 18, 19, 0.6) (CallPage.winScrim)

        public DownloadsPage(string? highlight = null, bool dialog = false)
        {
            InitializeComponent();

            highlightName = string.IsNullOrEmpty(highlight) ? null : highlight;
            dialogMode = dialog;

            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "downloads.html");

            if (dialogMode)
            {
                wrapAsDialog();
            }
        }

        /** The one constructor for the Downloads entries: the dialog on desktop, the page elsewhere. */
        public static DownloadsPage create(string? highlight = null)
        {
            bool desktop = DeviceInfo.Platform == DevicePlatform.WinUI || DeviceInfo.Platform == DevicePlatform.MacCatalyst;
            return new DownloadsPage(highlight, S9FixRules.downloadsDialog(desktop));
        }

        internal override bool ownsStageGround
        {
            get { return dialogMode; }
        }

        private void wrapAsDialog()
        {
            View? inner = Content;
            if (inner == null)
            {
                return;
            }
            Content = null;
            Grid root = new Grid { BackgroundColor = dialogScrim };
            BoxView scrim = new BoxView { Color = Colors.Transparent, HorizontalOptions = LayoutOptions.Fill, VerticalOptions = LayoutOptions.Fill };
            TapGestureRecognizer tap = new TapGestureRecognizer();
            tap.Tapped += (s, e) => onBack();   // a click outside the card closes
            scrim.GestureRecognizers.Add(tap);
            Border card = new Border
            {
                StrokeThickness = 0,
                StrokeShape = new Microsoft.Maui.Controls.Shapes.RoundRectangle { CornerRadius = new CornerRadius(16) },
                BackgroundColor = pageSurfaceColor,
                HorizontalOptions = LayoutOptions.Center,
                VerticalOptions = LayoutOptions.Center,
                Content = inner,
            };
            S9FixRules.dialogSize(0, 0, out double w0, out double h0);
            card.WidthRequest = w0;
            card.HeightRequest = h0;
            root.Children.Add(scrim);
            root.Children.Add(card);
            root.SizeChanged += (s, e) => sizeDialog(root);
            dialogCard = card;
            Content = root;
        }

        private void sizeDialog(Grid root)
        {
            if (dialogCard == null)
            {
                return;
            }
            S9FixRules.dialogSize(root.Width, root.Height, out double w, out double h);
            dialogCard.WidthRequest = w;
            dialogCard.HeightRequest = h;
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
            else if (current_url.StartsWith("ixian:downloadsoverlay:", StringComparison.Ordinal))
            {
                // display state only, no payload (the form of homeoverlay / cdoverlay)
                shellOverlayOpen = current_url.EndsWith(":1", StringComparison.Ordinal);
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                onBack();
            }
            else if (current_url.StartsWith("ixian:open:"))
            {
                // The WebView gives a NAME only; resolveDownloadPath refuses a name that leaves the
                // Downloads folder.
                string file_name = downloadNameFromUrl(e.Url, current_url, "ixian:open:");
                string path = TransferManager.resolveDownloadPath(file_name);
                if (path != null && File.Exists(path))
                {
                    // A file that is in use, or with no permission, must not throw out of the navigation
                    // handler.
                    try
                    {
                        SFileOperations.open(path);
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("Exception while opening a download: " + ex.GetType().Name);   // the type only: the message can carry the path
                    }
                }
            }
            else if (current_url.StartsWith("ixian:delete:"))
            {
                string file_name = downloadNameFromUrl(e.Url, current_url, "ixian:delete:");
                string path = TransferManager.resolveDownloadPath(file_name);
                if (path != null && File.Exists(path))
                {
                    // A locked or read-only file must not throw out of the navigation handler.
                    try
                    {
                        File.Delete(path);
                        SingleChatPage.noteFileDeleted();   // a chat load that runs tests its file rows again
                        ChatMediaStore.deleteSource(path);   // the file left this device: what was kept from it goes too, for every message (the path that C# resolved; never throws)
                    }
                    catch (Exception ex)
                    {
                        Logging.warn("Exception while deleting a download: " + ex.GetType().Name);   // the type only
                    }
                }
                // Load the list again in EVERY case: after a refused name or a failed delete too, the list
                // must show what is there.
                onLoad();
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

        // The name of a download comes from a PEER, and Open / Delete must act on exactly the file that the
        // page showed. The page encodes the name with encodeURIComponent, and it is decoded here ONE time,
        // from the RAW url, with Uri.UnescapeDataString (%xx only). The decoded url of onNavigating is only
        // the fallback, for a platform that gives no raw prefix (HttpUtility.UrlDecode is FORM decoding: a
        // '+' becomes a space). resolveDownloadPath still tests the result.
        // SettingsPage.downloadNameFromUrl is the same.
        private static string downloadNameFromUrl(string raw_url, string decoded_url, string prefix)
        {
            if (raw_url != null && raw_url.StartsWith(prefix, StringComparison.Ordinal))
            {
                try
                {
                    return Uri.UnescapeDataString(raw_url.Substring(prefix.Length));
                }
                catch (Exception ex)
                {
                    Logging.warn("Could not unescape a download file name: " + ex.GetType().Name);   // the type only: the message can carry the name
                }
            }
            return decoded_url.Substring(prefix.Length);
        }

        private void loadFiles()
        {
            Utils.sendUiCommand(this, "clearFiles");

            // EnumerateFiles throws for a folder that is not there, and the Downloads folder is there
            // only after an incoming transfer. The page then shows its empty state.
            if (!Directory.Exists(TransferManager.downloadsPath))
            {
                return;
            }

            foreach (var path in Directory.EnumerateFiles(TransferManager.downloadsPath))
            {
                // The time as raw epoch seconds: the page formats it for the app language.
                Utils.sendUiCommand(this, "addFile", Path.GetFileName(path), new DateTimeOffset(File.GetCreationTime(path)).ToUnixTimeSeconds().ToString());
            }
        }

        private void onLoad()
        {
            // The mirror of the page's overlay state starts CLOSED for a fresh document: an old `true` of
            // a document that is gone would take hardware Back for ever. onLoad also runs in the middle of
            // a session (after a delete, at OnAppearing): that is safe, because the confirm of the delete
            // reports its closed state itself.
            shellOverlayOpen = false;
            if (dialogMode)
            {
                // the page shows ✕ in place of ← and sends ixian:back at ✕ or Esc
                Utils.sendUiCommand(this, "setPresentation", "dialog");
            }
            loadFiles();

            // one time, after the list that it names (the page waits until its list is settled)
            if (highlightName != null)
            {
                string name = highlightName;
                highlightName = null;
                Utils.sendUiCommand(this, "highlightDownload", name);
            }

            // Execute timer-related functionality immediately
            updateScreen();
        }

        // Executed every second
        public override void updateScreen()
        {

        }

        private void onBack()
        {
            // The page is presented with pushPageLoaded (an overlay or a pinned pane): popPageAsync sends
            // the Back of an overlay to closeOverlay and the Back of a pushed page to PopAsync.
            popPageAsync();
        }

        /* HomePage asks this BEFORE closeTopOverlay: on a phone this page is an overlay of HomePage and never
         * gets OnBackButtonPressed itself. The same test as in OnBackButtonPressed. */
        public override bool routeShellBack()
        {
            if (shellOverlayOpen && pageLoaded)
            {
                Utils.sendUiCommand(this, "downloadsBack");
                return true;
            }
            return false;
        }

        protected override bool OnBackButtonPressed()
        {
            // An open dialog of the page takes Back before the page pops (the test of routeShellBack). A
            // document that is not loaded yet must not take Back.
            if (shellOverlayOpen && pageLoaded)
            {
                Utils.sendUiCommand(this, "downloadsBack");
                return true;
            }
            onBack();

            return true;
        }
    }
}