using IXICore;
using IXICore.Meta;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Storage;
using SPIXI.Lang;
using System;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
	public partial class EncryptionPassword : SpixiContentPage
    {
		public EncryptionPassword ()
		{
			InitializeComponent ();
            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "settings_encryption.html");
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {

        }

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
                popPageAsync();
            }
            else if (current_url.Equals("ixian:error", StringComparison.Ordinal))
            {
                displaySpixiAlert(SpixiLocalization._SL("settings-encryption-invalidpassword-title"), SpixiLocalization._SL("settings-encryption-invalidpassword-text"), SpixiLocalization._SL("global-dialog-ok"));
            }
            else if (current_url.StartsWith("ixian:changepass:", StringComparison.Ordinal))
            {
                // The phone route of the password change (on desktop the same verb runs inside SettingsPage:
                // keep the two in step). The Length test is EXACT: a longer split means that a password held
                // the delimiter, and split_url[2] would be a cut password that the user cannot type again. The
                // new password is also stored (WalletPassStore): the next start opens the wallet with the
                // stored one, and a backup is encrypted with it. Decide FIRST, speak SECOND: the alert and the
                // pop are outside the try, so a throw after a write that succeeded cannot show "wrong password".
                bool pass_changed = false;
                bool current_ok = false;   // the current password was right, so a failure is not "wrong password"
                try
                {
                    string[] split_url = current_url.Split(new string[] { "--1ec4ce59e0535704d4--" }, StringSplitOptions.None);
                    if (split_url.Length == 3 && split_url[2].Length >= 10
                        && IxianHandler.getWalletStorage().isValidPassword(split_url[1]))
                    {
                        current_ok = true;
                        if (changeWalletPassword(split_url[1], split_url[2]))
                        {
                            // Through the store. A store failure still counts as changed: the wallet IS encrypted with the new
                            // password (as in SettingsPage). The store logs it, and the retry view asks one time at the next start.
                            WalletPassStore.write(split_url[2]);
                            pass_changed = true;
                        }
                    }
                }
                catch (Exception ex)
                {
                    // NEVER log the URL or either password — only the exception.
                    Logging.error("Exception occured while changing the wallet password: {0}", ex);
                }
                if (pass_changed)
                {
                    displaySpixiAlert(SpixiLocalization._SL("settings-encryption-passwordchanged-title"), SpixiLocalization._SL("settings-encryption-passwordchanged-text"), SpixiLocalization._SL("global-dialog-ok"));
                    popPageAsync();
                }
                else if (current_ok)
                {
                    displaySpixiAlert(SpixiLocalization._SL("settings-encryption-passwordchanged-title") ?? "Password",
                        SpixiLocalization._SL("settings-encryption-notchanged-text") ?? "Your password was not changed. Check the free space on this device, then try again.",
                        SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                }
                else
                {
                    displaySpixiAlert(SpixiLocalization._SL("settings-encryption-invalidpassword-title"), SpixiLocalization._SL("settings-encryption-invalidpassword-current-text"), SpixiLocalization._SL("global-dialog-ok"));
                }
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;

        }

        /** The one password change of both hosts (this page and SettingsPage). True = the wallet file ON THE DISK opens with
         *  the new password; false = nothing changed. The caller checked the current password and stores the new one after a true. */
        internal static bool changeWalletPassword(string oldPass, string newPass)
        {
            WalletStorage wallet = IxianHandler.getWalletStorage();
            bool changed = WalletPassChange.run(wallet.filename, oldPass, newPass, wallet.writeWallet, (file, pass) => new WalletStorage(file).verifyWallet(file, pass), out string? why);
            if (!changed) Logging.error("Wallet password change did not take effect; the stored password was left unchanged (" + why + ").");
            return changed;
        }

        protected override bool OnBackButtonPressed()
        {
            popPageAsync();

            return true;
        }
    }
}