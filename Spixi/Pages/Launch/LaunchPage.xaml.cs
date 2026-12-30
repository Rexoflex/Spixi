using IXICore;
using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using Microsoft.Maui.Storage;
using Spixi;
using SPIXI.Interfaces;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    /* The launch flow is ONE page: the views welcome, create, restore and retry (unlock) are in one document (intro.html) and switch in place.
     *   · the shell changes the view by itself and reports it (ixian:view:<name>); C# keeps the view only for the hardware back button;
     *   · C# changes the view with the push setLaunchView (hardware back; too many wrong passwords);
     *   · the first view is in the document from its first frame (the string LaunchBootView), so a cold unlock starts on the retry view.
     * A create or a restore that ends well goes to Home. The three password parses (create, restore, proceed) must stay as they
     * are: see the note at ixian:create: in onNavigating. */
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class LaunchPage : SpixiContentPage
    {
        private bool acceptedTerms = false;
        private int attempts = 0;               // wrong unlock attempts (retry view)

        // Which view the shell is showing. C# only needs this for the hardware back
        // button; the shell owns the actual switch.
        private string currentView = "welcome";
        /* True when the shell reports an open sheet (ixian:launchoverlay:1); cleared when it reports :0 and at each view report. The shell
         * sends the state itself, never a toggle, and sends it again after each `launchBack`, so a stale value corrects itself. */
        private bool shellOverlayOpen = false;

        public LaunchPage() : this("welcome")
        {
        }

        public LaunchPage(string bootView)
        {
            InitializeComponent();
            NavigationPage.SetHasNavigationBar(this, false);

            currentView = bootView == "retry" ? "retry" : "welcome";

            takeBackCutOffReplace();   // before the user can unlock or choose

            if (currentView == "welcome")
            {
                // A new install starts in English; the language control of the welcome view changes it. Not on the retry view: that
                // account has a language already.
                string lang = "en-us";
                if (SpixiLocalization.loadLanguage(lang))
                {
                    Preferences.Default.Set("language", lang);
                }
            }

            loadIntro();
        }

        // One document, one WebView. The first view is in the document from its first frame (the string LaunchBootView).
        private void loadIntro()
        {
            setCurrentView(currentView);
            loadPage(webView, "intro.html");
        }

        /* The boot string is written at EVERY view change, not only in the constructor: reload() and reloadAllPages() make the document
         * again at any time (a theme change does), and the shell then starts on the view of this string. */
        private void setCurrentView(string view)
        {
            currentView = view;
            SpixiLocalization.addCustomString("LaunchBootView", currentView);
        }

        // Follow the shell's own switch (it already moved) — nothing is pushed back.
        private void trackView(string view)
        {
            setCurrentView(view);
        }

        // Drive the shell the other way (retry lockout, hardware back).
        private void switchView(string view)
        {
            setCurrentView(view);
            Utils.sendUiCommand(this, "setLaunchView", view);
        }

        private void onLoad()
        {
            Utils.sendUiCommand(this, "setVersion", Config.version);
            /* No wallet file on this device = no live account: each spixi.* key in the shared WebView store is a leftover that a create or a
             * restore would inherit. It is cleared HERE, at the load of this page, before a create or a restore starts.
             * The retry view keeps its store: a wallet file is there, and the store belongs to that account. */
            if (!File.Exists(Path.Combine(Config.spixiUserFolder, Config.walletFile)))   // Node.checkForExistingWallet's own test, without its error log line
            {
                Utils.sendUiCommand(this, "wipeLocalState");
            }
            if(!acceptedTerms)
            {
                Utils.sendUiCommand(this, "showTerms");
            }
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {

        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
            // Cancel first: a throw in a branch must not leave an ixian: navigation for the WebView to load.
            e.Cancel = true;

            /* The branch is chosen by a test at the START of `verb` (the URL from its first `ixian:`), never by Contains() on the
             * whole URL: the payload is free text (a password) and must never choose the branch.
             * The PARSES below still cut `current_url` as they always did (IndexOf for create, Split for restore and proceed), on
             * purpose: wallets are encrypted under the passwords that today's decode and parse give. Only the choice of the branch
             * uses `verb`. */
            int verb_start = current_url.IndexOf("ixian:", StringComparison.Ordinal);
            string verb = verb_start >= 0 ? current_url.Substring(verb_start) : current_url;

            // The log gets the NAME of the verb only: three verbs of this page carry a wallet password, and the user can share the log file.
            logVerbName(verb);

            // A verb with no payload is matched with Equals on the whole URL; a verb with a payload with StartsWith on `verb`
            // (ixian:language: on the whole URL).
            if (current_url.Equals("ixian:introload", StringComparison.Ordinal))
            {
                onLoad();
            }
            // ixian:create, ixian:restore and ixian:back are the view words of an older built page; today's page sends ixian:view:<name>.
            else if (current_url.Equals("ixian:create", StringComparison.Ordinal))
            {
                trackView("create");
            }
            else if (current_url.Equals("ixian:restore", StringComparison.Ordinal))
            {
                trackView("restore");
            }
            else if (current_url.Equals("ixian:back", StringComparison.Ordinal))
            {
                // The shell is on welcome already; this only keeps C# in step.
                trackView("welcome");
            }
            // The shell opened a sheet (Terms, Privacy, the language list) or closed it: hardware back closes the sheet first.
            else if (verb.StartsWith("ixian:launchoverlay:", StringComparison.Ordinal))
            {
                shellOverlayOpen = verb.EndsWith(":1", StringComparison.Ordinal);
                e.Cancel = true;
                return;
            }
            /* The view report, from the one place where the shell changes its view. The value is held to the four known views: this field
             * decides if hardware back is swallowed. */
            else if (verb.StartsWith("ixian:view:", StringComparison.Ordinal))
            {
                string v = verb.Substring("ixian:view:".Length);
                if (v == "welcome" || v == "create" || v == "restore" || v == "retry")
                {
                    // A new view starts with no open sheet for C#: the flag must not live on into the next view. (The shell
                    // sends its own state at each open and close of a sheet, and again after each `launchBack`.)
                    shellOverlayOpen = false;
                    trackView(v);
                }
            }
            else if (current_url.Equals("ixian:accept", StringComparison.Ordinal))
            {
                acceptedTerms = true;
            }
            else if (verb.StartsWith("ixian:reportTranslation:", StringComparison.Ordinal))
            {
                // The link "Report a translation problem". The payload is a language CODE only: C# checks it against the languages of the
                // app and builds the mail address itself (Utils.openTranslationReport).
                Utils.openTranslationReport(verb.Substring("ixian:reportTranslation:".Length));
            }
            else if (current_url.StartsWith("ixian:language:", StringComparison.Ordinal))
            {
                string lang = current_url.Substring("ixian:language:".Length);
                // Fenced: loadLanguage reads a dictionary file and loadIntro makes the document again, and both can throw. No secret is
                // here: the URL carries a language code only.
                runFencedVerb("ixian:language:", () =>
                {
                    if(SpixiLocalization.loadLanguage(lang))
                    {
                        Preferences.Default.Set("language", lang);
                    }
                    // the pick only exists on the welcome view, and the reload re-boots there
                    currentView = "welcome";
                    loadIntro();
                    Utils.sendUiCommand(this, "showOnboardingSection");
                });
            }
            else if (current_url.Equals("ixian:avatar", StringComparison.Ordinal))
            {
                _ = onChangeAvatarAsync(sender, e);
            }
            else if (current_url.Equals("ixian:error", StringComparison.Ordinal))
            {
                displaySpixiAlert(SpixiLocalization._SL("intro-new-emptynick-title") ?? "Nickname required", SpixiLocalization._SL("intro-new-emptynick-text") ?? "Please enter a nickname to continue.", SpixiLocalization._SL("global-dialog-ok") ?? "OK");   // English when the locale has no text
            }
            else if (verb.StartsWith("ixian:create:", StringComparison.Ordinal))
            {
                /* ONE cut at the FIRST ':' — nick = the text before it, password = the rest as it is, with every later ':'. The shell
                 * refuses a nick with ':'.
                 * DO NOT change the HttpUtility.UrlDecode above, and do not make the three password parses (create, restore, proceed)
                 * alike: wallets are encrypted under the passwords that today's decode and parse give. Another decode or parse locks
                 * users out of their wallets. */
                string payload = current_url.Substring(current_url.IndexOf("ixian:create:", StringComparison.Ordinal) + "ixian:create:".Length);
                int sep = payload.IndexOf(':');
                string nick = sep >= 0 ? payload.Substring(0, sep) : payload;
                string pass = sep >= 0 ? payload.Substring(sep + 1) : "";

                // Create the account
                // Fenced: the parse above cannot throw (StartsWith proved that the text is there, and both cuts come from it), so the
                // call is the one statement of this branch that can.
                runFencedVerb("ixian:create:", () => onCreateAccount(nick, pass));
            }
            else if (current_url.Equals("ixian:selectfile", StringComparison.Ordinal))
            {
                onSelectFile();
            }
            else if (verb.StartsWith("ixian:restore:", StringComparison.Ordinal))
            {
                string[] split = current_url.Split(new string[] { "ixian:restore:" }, StringSplitOptions.None);
                // The guard must match the split[1] read below.
                if (split.Count() < 2)
                {
                    e.Cancel = true;
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                    Utils.sendUiCommand(this, "showPasswordError");
                    return;
                }

                // A wallet is loaded in this process: a restore must not run over it. The same guard as in onCreateAccount.
                if (IxianHandler.getWalletList().Count > 0)
                {
                    // Its own text, not the text of create: it names the way to restore another account.
                    displaySpixiAlert(SpixiLocalization._SL("intro-restore-walletexists-title") ?? "Account already on this device",
                        SpixiLocalization._SL("intro-restore-walletexists-text") ?? "An account already exists on this device. To use it, restart Spixi. To restore a different account: restart Spixi, open Account › Delete data… › Delete account, then open Restore again.",
                        SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                    e.Cancel = true;
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                    return;
                }

                string password = split[1]; // Todo: secure this
                /* ASK FIRST. No wallet is loaded here, but the user folder can still hold the contacts of an account whose wallet file is
                 * gone, and an account backup replaces them. Cancel changes nothing: the form is free again, the staged file stays. Asked
                 * one time for each staged file (a retry with a wrong password does not ask again; onSelectFile clears the answer).
                 * With a wallet file on the disk, the question about the old account stands for both (askThenReplace). */
                if (SpixiFlags.S20G && !restoreReplaceConfirmed && S20GRules.needsReplaceConfirm(Config.spixiUserFolder, Config.walletFile))
                {
                    runFencedVerb("ixian:restore:", () => confirmReplaceThenRestore(password));   // fenced, as each call that has the password
                    return;
                }
                // Fenced: onRestore reads the staged file, decrypts it, unpacks an archive and moves files. Each of these can throw, and
                // the password is in reach.
                runFencedVerb("ixian:restore:", () =>
                {
                    if(!onRestore(password))
                    {
                        e.Cancel = true;
                        Utils.sendUiCommand(this, "removeLoadingOverlay");
                    }
                });
            }
            else if (verb.StartsWith("ixian:proceed:", StringComparison.Ordinal))
            {
                string[] split = current_url.Split(new string[] { "ixian:proceed:" }, StringSplitOptions.None);
                // The guard must match the split[1] read below.
                if(split.Count() < 2)
                {
                    e.Cancel = true;
                    return;
                }

                string password = split[1]; // Todo: secure this
                // Fenced: proceed opens and decrypts the wallet file, and a damaged or held file throws.
                runFencedVerb("ixian:proceed:", () => proceed(password));
            }
            else if (current_url.Trim().StartsWith("file:", StringComparison.OrdinalIgnoreCase))
            {
                // allow normal navigation only for local files
                e.Cancel = false;
                return;
            }
            e.Cancel = true;

        }

        /* The fence for the branches that carry a wallet password in plain text (ixian:create:, ixian:restore:, ixian:proceed:, and
         * the questions that go on with one of them: askThenReplace, confirmReplaceThenRestore); ixian:language: uses it too.
         * A throw of such a branch must stop HERE, inside the branch: the URL of such a navigation must not leave this handler in
         * an exception.
         * The catch says the NAME of the verb and the TYPE of the exception. Never the URL, never ex.Message: a message can repeat the
         * value that caused it, and on this page that value is the password.
         * The catch must also free the form: the forms wait, disabled, for an answer of C#, and removeLoadingOverlay is that answer.
         * The push has its own fence, so that it cannot throw into the handler. */
        private void runFencedVerb(string verb_name, Action branch)
        {
            try
            {
                branch();
            }
            catch (Exception ex)
            {
                Logging.error("LaunchPage " + verb_name + " failed: " + ex.GetType().Name);
                try
                {
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                }
                catch (Exception)
                {
                    // best effort: the push must not become a second throw
                }
            }
        }

        /* The NAME of a verb for the log. It ends at the second ':', so "ixian:create:<nick>:<password>" is logged as "ixian:create:";
         * a verb with no second ':' is logged whole. A name with another character than a letter, a digit or ':' and a URL with no
         * `ixian:` in it are logged as a fixed word, never by their content. Never throws. */
        private static void logVerbName(string verb)
        {
            try
            {
                if (verb == null || !verb.StartsWith("ixian:", StringComparison.Ordinal))
                {
                    Logging.info("LaunchPage verb: <non-ixian navigation>");
                    return;
                }
                int sep = verb.IndexOf(':', "ixian:".Length);
                string name = sep >= 0 ? verb.Substring(0, sep + 1) : verb;
                foreach (char c in name)
                {
                    if (!char.IsLetterOrDigit(c) && c != ':')
                    {
                        Logging.info("LaunchPage verb: <unrecognized>");
                        return;
                    }
                }
                Logging.info("LaunchPage verb: " + name);
            }
            catch (Exception)
            {
                // the log line must never break the dispatch
            }
        }

        /* Hardware back. An open sheet closes first; create and restore go back to welcome in the same document. On welcome and on the
         * retry view, back leaves the app when this page is the root (a new install, a cold unlock): see the test of the stack below. */
        protected override bool OnBackButtonPressed()
        {
            Logging.info("LaunchPage back: view=" + currentView + " overlay=" + shellOverlayOpen);
            if (shellOverlayOpen)
            {
                // one level at a time: the sheet closes, the view stays
                Utils.sendUiCommand(this, "launchBack");
                return true;
            }
            if (currentView == "create" || currentView == "restore")
            {
                switchView("welcome");
                return true;
            }

            /* A page is behind this one and no wallet is loaded: back is swallowed, because the page behind belongs to no account.
             * The test of the stack is needed: on a new install and on the retry view this page is the root, and back there must
             * leave the app. */
            if (Navigation.NavigationStack.Count > 1 && IxianHandler.wallets.Count == 0)
            {
                Logging.info("LaunchPage back: swallowed, a page sits behind us and no wallet is loaded (#585)");
                return true;
            }

            return base.OnBackButtonPressed();
        }

        public async Task onChangeAvatarAsync(object sender, EventArgs e)
        {
            SpixiImageData? spixi_img_data = await SFilePicker.PickImageAsync();
            Stream? stream = spixi_img_data?.stream;

            if (stream == null)
            {
                return;
            }

            var file_path = IxianHandler.localStorage.getOwnAvatarPath(false);
            try
            {
                byte[] image_bytes = null;
                using (MemoryStream ms = new MemoryStream())
                {
                    stream.CopyTo(ms);
                    stream.Close();
                    image_bytes = SFilePicker.ResizeImage(ms.ToArray(), 960, 960, 80);
                    if(image_bytes == null)
                    {
                        return;
                    }
                }

                if (oldAccountOnDevice)   // the file is ITS avatar until the user agrees to put it aside: the new picture waits in memory
                {
                    pickedAvatar = image_bytes;
                    Utils.sendUiCommand(this, "loadAvatar", "data:image/jpeg;base64," + Convert.ToBase64String(image_bytes));
                    return;
                }

                FileStream fs = new FileStream(file_path, FileMode.OpenOrCreate, FileAccess.Write);
                fs.Write(image_bytes, 0, image_bytes.Length);
                fs.Close();
            }
            catch (Exception ex)
            {
                await displaySpixiAlert(SpixiLocalization._SL("intro-new-avatarerror-title") ?? "Could not set the avatar", ex.ToString(), SpixiLocalization._SL("global-dialog-ok") ?? "OK");   // English when the locale has no text
                return;
            }

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(file_path));
        }

        // Each failure path must ALSO push removeLoadingOverlay: the create form waits, disabled, and that push frees it. An alert
        // alone leaves the form dead.
        private void showCreateFailed(bool nothingChanged = false)
        {
            MainThread.BeginInvokeOnMainThread(() => {
                // _SL answers null when the locale has no such text: an English text is better than an empty alert.
                displaySpixiAlert(SpixiLocalization._SL("intro-new-walleterror-title") ?? "Could not create account",
                    nothingChanged ? SpixiLocalization._SL("intro-oldaccount-failed-text") ?? OldAccountStays
                        : SpixiLocalization._SL("intro-new-walleterror-text") ?? "Something went wrong while creating your account. Please try again.",
                    SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                Utils.sendUiCommand(this, "removeLoadingOverlay");
            });
        }

        public void onCreateAccount(string nick, string pass)
        {
            // Node.generateWallet answers false for "a wallet is loaded" as for a real failure: this case gets its own alert here.
            if (IxianHandler.getWalletList().Count > 0)
            {
                displaySpixiAlert(SpixiLocalization._SL("intro-new-walletexists-title") ?? "Account already exists",
                    SpixiLocalization._SL("intro-new-walletexists-text") ?? "An account already exists on this device. Restart Spixi to continue with it.",
                    SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                Utils.sendUiCommand(this, "removeLoadingOverlay");
                return;
            }

            if (oldAccountOnDevice)   // a wallet file that did not open: ask before anything changes
            {
                askThenReplace(true, () => createAccount(nick, pass, true));
                return;
            }
            createAccount(nick, pass, false);
        }

        private void createAccount(string nick, string pass, bool replaceOld)
        {
            // Generate the account on a different thread
            new Thread(() =>
            {
                // The whole body is in one try: a throw after the wallet is made still ends in an alert and a free form, and the wake
                // locks are released on each path.
                bool wake_lock_sd = false;
                bool wake_lock_p = false;
                try
                {
                    // Aquire the wake lock
                    wake_lock_sd = SPowerManager.AquireLock("screenDim");
                    wake_lock_p = SPowerManager.AquireLock("partial");

                    if (makeWallet(replaceOld, pass, out bool nothingChanged))
                    {
                        /* A NEW wallet has no live store. onLoad clears the store only when no wallet file is there, so a create over an
                         * old wallet file clears it here, before the navigation is posted (the same queue: this push runs first). */
                        Utils.sendUiCommand(this, "wipeLocalState");
                        ChatMediaStore.wipe();   // a new account starts with no thumbnail or voice peaks of an account that was on this device before; never throws
                        SAvatarHeal.clear();
                        IxianHandler.localStorage.nickname = nick;
                        IxianHandler.localStorage.writeAccountFile();

                        Preferences.Default.Remove("lockenabled");
                        DefaultsRules.writeNewAccount(SpixiFlags.DefaultAppLockOn, SpixiFlags.DefaultPayConfirmOn, SPayments.paymentAuthSupported(), SPayments.PAYMENT_AUTH_PREF);   // ★ defaultsb (#1750)
                        pushNewAccountPageDefaults();   // the page defaults of a new account (one push, before the navigation below)
                        Preferences.Default.Remove("walletpass");
                        /* A create is not a restore: with no reminder stamp, the backup reminder shows when the account has something
                         * to lose (HomePage.displayBackupReminder). A restore SETS the stamp, so a failed restore before this create
                         * must not leave it. */
                        Preferences.Default.Remove("backupReminderTimestamp");
                        /* A wallet made on this device has no history, so the wallet tab does not show the blockchain scan for it.
                         * Nothing else tells a new wallet from a restored one: the create writes the mark, a restore removes it,
                         * Delete account removes it. No mark = the scan is shown. */
                        Preferences.Default.Set("walletCreatedHere", "1");

                        /* The password of the new wallet goes through the store. A false answer is logged inside; the create goes on,
                         * and the next cold start asks for the password one time (the retry view). */
                        WalletPassStore.write(pass);

                        // Prepare the balances list
                        List<Address> address_list = IxianHandler.getWalletStorage().getMyAddresses();
                        foreach (Address addr in address_list)
                        {
                            IxianHandler.balances.Add(addr, new Balance(addr, 0));
                        }

                        goHome();
                    }
                    else
                    {
                        showCreateFailed(nothingChanged);   // the alert, and the form is free again
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Exception in account creation: " + ex);
                    showCreateFailed();       // the same after a throw
                }
                finally
                {
                    // Release the wake lock
                    if (wake_lock_sd)
                        SPowerManager.ReleaseLock("screenDim");
                    if (wake_lock_p)
                        SPowerManager.ReleaseLock("partial");
                }
            }).Start();
        }

        /** True when the user said "Restore" to the question about the contacts for the file staged now; cleared when a new file is
         *  staged (onSelectFile). A retry of the same file with another password does not ask again. */
        private bool restoreReplaceConfirmed = false;

        /* The question about the contacts, then the restore. The branch runs on the main thread, the alert is posted there and the answer
         * comes back there, so onRestore runs on the same thread as without the question. The password is passed on and never logged.
         * No task (the alert could not be posted) counts as Cancel. */
        private async void confirmReplaceThenRestore(string password)
        {
            // async void: the WHOLE body is in one try, so that no throw reaches the main-thread context (that ends the app). The log
            // gets the type of the exception only: the password is in scope.
            try
            {
                bool replace = false;
                try
                {
                    Task<bool> ask = displaySpixiAlert(
                        SpixiLocalization._SL("intro-restore-replace-title") ?? "Restore on this device?",
                        SpixiLocalization._SL("intro-restore-replace-text") ?? "This device still has contacts from an account whose wallet file is missing. An account backup replaces them with its own contacts, and a copy of the current ones is kept in the Spixi data folder. A wallet file alone does not change them.",
                        SpixiLocalization._SL("intro-restore-replace-confirm") ?? "Restore",
                        SpixiLocalization._SL("global-dialog-cancel") ?? "Cancel");
                    replace = ask != null && await ask;
                }
                catch (Exception ex)
                {
                    Logging.warn("[RESTORE] the replace question failed (" + ex.GetType().Name + ")");
                    replace = false;
                }
                if (!replace)
                {
                    Logging.info("[RESTORE] the user kept the contacts on this device");
                    try { Utils.sendUiCommand(this, "removeLoadingOverlay"); } catch (Exception) { }
                    return;
                }
                restoreReplaceConfirmed = true;
                runFencedVerb("ixian:restore:", () =>
                {
                    if (!onRestore(password))
                    {
                        Utils.sendUiCommand(this, "removeLoadingOverlay");
                    }
                });
            }
            catch (Exception ex)
            {
                Logging.warn("[RESTORE] the replace path failed (" + ex.GetType().Name + ")");
                try { Utils.sendUiCommand(this, "removeLoadingOverlay"); } catch (Exception) { }
            }
        }

        // Shows a file picker to select the wallet file
        private async void onSelectFile()
        {
            byte[] _data = null;
            // The page shows the name of the file that the user picked (SpixiImageData.name), not the name of the staging file; the
            // staging path is the fallback when a platform gives no name.
            string pickedName = null;
            try
            {
                SpixiImageData fileData = await SFilePicker.PickFileAsync();
                if (fileData == null)
                    return; // User canceled file picking

                pickedName = fileData.name;

                var stream = fileData.stream;
                _data = new byte[stream.Length];
                stream.Read(_data, 0, (int)stream.Length);
            }
            catch (Exception ex)
            {
                Logging.error("Exception choosing file: " + ex.ToString());
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file", SpixiLocalization._SL("intro-restore-file-selecterror-text") ?? "The file could not be selected. Try again, or copy the backup file to this device first.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                return;
            }

            if (_data == null)
            {
                await displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file", SpixiLocalization._SL("intro-restore-file-readerror-text") ?? "The file could not be read. Check that the backup file is complete, then try again.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
                return;
            }

            string docpath = Config.spixiUserFolder;
            string filepath = Path.Combine(docpath, Config.walletFile + ".tmp");
            try
            {
                File.WriteAllBytes(filepath, _data);
            }
            catch (Exception ex)
            {
                Logging.error("Exception caught in process: {0}", ex);
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file", SpixiLocalization._SL("intro-restore-file-writeerror-text") ?? "The file could not be prepared. Check the free space on this device, then try again.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                return;
            }

            restoreReplaceConfirmed = false;   // a new file: the question about the contacts is asked again
            oldAccountConfirmed = false;       // and the old account question
            Utils.sendUiCommand(this, "setUploadedFileName", pickedName ?? filepath);
        }

        /* The preference writes of a restore. Both restore paths call this only AFTER the wallet verified, before
         * Node.loadWallet(pass): a restore with a wrong password changes no preference and not the stored password. */
        private static void applyRestorePrefs(string pass)
        {
            Preferences.Default.Remove("lockenabled");
            DefaultsRules.writeNewAccount(SpixiFlags.DefaultAppLockOn, SpixiFlags.DefaultPayConfirmOn, SPayments.paymentAuthSupported(), SPayments.PAYMENT_AUTH_PREF);   // ★ defaultsb (#1750)

            /* A restored account comes from a backup, so the backup reminder must not show at once (without a stamp it shows as soon
             * as the account has a contact). The stamp starts the reminder period (Config.backupReminder) at the restore. */
            Preferences.Default.Set("backupReminderTimestamp", Clock.getTimestamp().ToString());
            // A restore can bring years of history: the mark of a create goes. Both restore paths come through here.
            Preferences.Default.Remove("walletCreatedHere");

            // Through the store; a false answer is logged inside.
            WalletPassStore.write(pass);
        }

        /* The two WebView-store defaults of a NEW account (PageDefaultsRules): "Load pictures and GIFs" off, and "List density" compact
         * on the desktop only. Called from the three new-account sites only (the create; both restore paths after applyRestorePrefs,
         * so after the verify), never from proceed, onLoad or a start path. Two fixed digits from two switches and the platform; both
         * "0" = no push. The push goes out on THIS page before the caller posts its navigation to Home, so it runs first. When it
         * turns the pictures off, C#'s own copy (SAutoDownload.loadPictures) is written off too, and so is "Download photos
         * automatically" (SAutoDownload.setting). Never throws: a throw is logged by its exception TYPE only, and the create or
         * restore goes on. */
        private void pushNewAccountPageDefaults()
        {
            try
            {
                bool desktop = Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.WinUI
                    || Microsoft.Maui.Devices.DeviceInfo.Platform == Microsoft.Maui.Devices.DevicePlatform.MacCatalyst;
                string[]? args = PageDefaultsRules.newAccountArgs(SpixiFlags.DefaultMediaTapToLoad, SpixiFlags.DefaultListCompact, desktop);
                Logging.info(PageDefaultsRules.logLine(args));
                if (args != null)
                {
                    Utils.sendUiCommand(this, PageDefaultsRules.PushName, args[0], args[1]);
                    if (PageDefaultsRules.mirrorLoadPicturesOff(args))
                    {
                        SAutoDownload.loadPictures = false;   // C#'s own copy of the setting (the offer preview and the word for the pages read it); the setter logs a failure by its type
                        SAutoDownload.setting = S11ChatRules.AutoOff;   // a choice of an account that was on this device before does not go over to this one
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.warn("[DEFAULTS] new account page failed (" + ex.GetType().Name + ")");
            }
        }

        // Attempt to restore the wallet
        private bool onRestore(string pass)
        {
            string source_path = Path.Combine(Config.spixiUserFolder, Config.walletFile) + ".tmp";
            if(!File.Exists(source_path))
            {
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file", SpixiLocalization._SL("intro-restore-file-selecterror-text") ?? "The file could not be selected. Try again, or copy the backup file to this device first.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                return false;
            }
            /* restoreAccountFile has five ends, and only ONE of them goes on to the bare-wallet path: "not an account backup". An account
             * backup that failed must not go there: the wallet path would check a backup as a wallet and tell the user "wrong
             * password" for a disk fault. */
            switch (restoreAccountFile(source_path, pass))
            {
                case RestoreOutcome.Restored:
                    return true;

                case RestoreOutcome.FailedReported:
                    // Already told, already released — nothing to add.
                    return false;

                case RestoreOutcome.AskFirst:
                    askThenReplace(false, () => restoreOverOldAccount(pass));
                    return true;   // the form waits for the answer

                case RestoreOutcome.Failed:
                    // The file IS an account backup (its header matched): say that it could not be restored, free the form and stop.
                    // The bare-wallet path must NOT run (see above). The staged file stays, so the user can try again with it.
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                    displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file", SpixiLocalization._SL("intro-restore-account-failed-text") ?? "This is a Spixi account backup, but it could not be restored. Check the free space on this device, then try again with the original backup file.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                    return false;

                case RestoreOutcome.NotAnAccountBackup:
                default:
                    // A bare wallet file, or a wrong password (the two cannot be told apart before the header). The wallet path
                    // handles both.
                    restoreWalletFile(source_path, pass);
                    return true;
            }
        }

        /* Where RestoreMoves parks the files that a restore replaces: it can only hold older account files of this device. After a
         * restore, a stash that is not empty becomes restore-previous/<yyyyMMdd-HHmmss> (keepPreviousContacts; with the switch S20G
         * off it is deleted: see putInPlace). The account wipe removes the stash and the kept folders. */
        internal const string RestoreStashFolder = "tmp_restore_prev";

        /* Keep what the restore parked (the contacts tree, account.ixi and the own avatar of before) in a dated folder in the user
         * folder. The log gets fixed words and a count: no path, no address. A failure logs the exception type and leaves the stash
         * where it is (never deleted): the next restore tries to keep it first and, if that fails again, parks into a fresh stash
         * (S20GRules.chooseStash). */
        private static void keepPreviousContacts(string stashDir)
        {
            try
            {
                string? kept = RestoreMoves.keepPrevious(stashDir, Config.spixiUserFolder, DateTime.Now, out int contacts);
                if (kept != null)
                {
                    Logging.info("[RESTORE] kept the previous contact list (" + contacts + " items)");
                }
            }
            catch (Exception ex)
            {
                Logging.warn("[RESTORE] the previous contact list stays in the restore stash (" + ex.GetType().Name + ")");
            }
            excludeKeptFromBackup();
        }

        /* The kept contact lists stay on THIS device: iOS and Mac Catalyst mark their one parent folder (restore-previous/) as not in
         * the iCloud / Finder backup. Android excludes it in backup_rules.xml and data_extraction_rules.xml; Windows has no device
         * backup. Set each time a restore touched the folder. Never throws; the log gets the type only. */
        private static void excludeKeptFromBackup()
        {
#if IOS || MACCATALYST
            try
            {
                string dir = Path.Combine(Config.spixiUserFolder, S20GRules.KeptParent);
                if (!Directory.Exists(dir))
                {
                    return;
                }
                using Foundation.NSUrl url = Foundation.NSUrl.FromFilename(dir);
                if (!url.SetResource(Foundation.NSUrl.IsExcludedFromBackupKey, Foundation.NSNumber.FromBoolean(true), out Foundation.NSError err) && err != null)
                {
                    Logging.warn("[RESTORE] the backup exclusion of the kept contact lists failed");
                }
            }
            catch (Exception e)
            {
                Logging.warn("[RESTORE] the backup exclusion of the kept contact lists threw (" + e.GetType().Name + ")");
            }
#endif
        }

        /* The ways in which restoreAccountFile can end. NotAnAccountBackup is the only one that goes on to the bare-wallet path. */
        private enum RestoreOutcome
        {
            NotAnAccountBackup,
            Restored,
            Failed,
            /* An account backup that failed, and the method has ALREADY told the user why (the password error, or its own alert)
             * and freed the form: the caller must add nothing. */
            FailedReported,
            /* The backup opened with its password and an old account is on the device: the user decides first. Nothing moved. */
            AskFirst,
        }

        private RestoreOutcome restoreAccountFile(string source_path, string pass)
        {
            // TODO add file header
            string tmpDirectory = Path.Combine(Config.spixiUserFolder, "tmp_zip");
            // Declared outside the try: the catch needs it to tell the two kinds of failure apart.
            bool headerMatched = false;
            /* True from the point where the account files are in place and the wallet is loaded. A throw in the clean-up after that
             * point must not report a failed restore for an account that is installed. */
            bool restoreCommitted = false;
            try
            {
                if(Directory.Exists(tmpDirectory))
                {
                    Directory.Delete(tmpDirectory, true);
                }
                // A run that was killed can leave the scratch archive of an earlier try on the disk, and nothing later knows its
                // name: it is removed here.
                try
                {
                    string strayZip = source_path + ".zip";
                    if (File.Exists(strayZip)) { File.Delete(strayZip); }
                }
                catch (Exception) { }
                Directory.CreateDirectory(tmpDirectory);
                byte[] decrypted = CryptoManager.lib.decryptWithPassword(File.ReadAllBytes(source_path), pass, true);
                if (decrypted == null)
                {
                    // A wrong password, or not our envelope: the two cannot be told apart here, and both belong to the wallet path,
                    // which tells the user about the password.
                    Directory.Delete(tmpDirectory, true);
                    return RestoreOutcome.NotAnAccountBackup;
                }
                byte[] header = UTF8Encoding.UTF8.GetBytes("SPIXIACCB1");
                // A file shorter than the header is not an account backup either (a read past its end would throw into the catch,
                // which would report a failed account restore).
                if (decrypted.Length < header.Length)
                {
                    Directory.Delete(tmpDirectory, true);
                    return RestoreOutcome.NotAnAccountBackup;
                }
                for(int i = 0; i < header.Length; i++)
                {
                    if(decrypted[i] != header[i])
                    {
                        Directory.Delete(tmpDirectory, true);
                        return RestoreOutcome.NotAnAccountBackup;
                    }
                }
                /* Past this line the file IS an account backup: each exit from here is a FAILED ACCOUNT RESTORE, never "not ours". The
                 * bare-wallet path would check an account backup as a wallet and report a password error for a disk fault. */
                headerMatched = true;
                byte[] zipFileBytes = decrypted.Skip(header.Length).ToArray();
                /* The staged file is NOT used up: the archive goes to its own scratch file. The wallet inside is verified after this
                 * point, so the staged file must stay whole through each failure — the user types again with the same file. */
                string zipPath = source_path + ".zip";
                File.WriteAllBytes(zipPath, zipFileBytes);
                try
                {
                    ZipFile.ExtractToDirectory(zipPath, tmpDirectory);
                }
                finally
                {
                    try { if (File.Exists(zipPath)) { File.Delete(zipPath); } } catch (Exception) { }
                }
                /* Backups that an older version made on Windows have entry names with "\" ("Acc\<address>\<file>"). On Android, iOS
                 * and the Mac the unpack makes FILES with a backslash in the name, not the Acc tree: this loop moves them to their
                 * folders.
                 * THE FENCE of that move: on these platforms "\" is an ordinary character of a file name, so the unpack does not stop
                 * a name that leaves the folder once the "\" becomes a separator. The loop fails closed: an entry must be a plain
                 * relative name (isPlainRelativeEntry), and the moved file AND its parent folder must stay under tmp_zip. It runs
                 * BEFORE the wallet of the backup is verified. A refused entry is skipped and counted. Only the COUNT is logged: the
                 * name comes from the archive, and the user can share the log file. The entries of a backup of ours are plain names
                 * ("Acc/<address>/<file>", "account.ixi", "own_avatar.jpg", "wallet.ixi"). */
                string fenceRoot = Path.GetFullPath(tmpDirectory);
                if (!fenceRoot.EndsWith(Path.DirectorySeparatorChar.ToString(), StringComparison.Ordinal))
                {
                    // The prefix test compares a FOLDER: without the separator at the end, a folder beside it whose name starts
                    // with "tmp_zip" would pass.
                    fenceRoot += Path.DirectorySeparatorChar;
                }
                int refusedStrays = 0;
                foreach (var strayFile in Directory.EnumerateFiles(tmpDirectory))
                {
                    string strayName = Path.GetFileName(strayFile);
                    if (strayName.IndexOf('\\') <= 0)
                    {
                        continue;
                    }
                    string strayRelative = strayName.Replace('\\', Path.DirectorySeparatorChar);
                    if (!isPlainRelativeEntry(strayRelative))
                    {
                        refusedStrays++;
                        continue;
                    }
                    string rehomed = Path.GetFullPath(Path.Combine(tmpDirectory, strayRelative));
                    string? rehomedParent = Path.GetDirectoryName(rehomed);
                    // Both tests, and both fail closed. The parent has its own test because CreateDirectory runs on it before the
                    // file moves.
                    if (!rehomed.StartsWith(fenceRoot, StringComparison.Ordinal)
                        || string.IsNullOrEmpty(rehomedParent)
                        || !rehomedParent.StartsWith(fenceRoot, StringComparison.Ordinal))
                    {
                        refusedStrays++;
                        continue;
                    }
                    Directory.CreateDirectory(rehomedParent);
                    File.Move(strayFile, rehomed);
                }
                if (refusedStrays > 0)
                {
                    Logging.warn("restoreAccountFile: " + refusedStrays + " backup entries left the extraction folder and were refused");
                }
                string tmpWalletFile = Path.Combine(tmpDirectory, Config.walletFile);
                WalletStorage ws = new WalletStorage(tmpWalletFile);
                if (!ws.verifyWallet(tmpWalletFile, pass))
                {
                    Directory.Delete(tmpDirectory, true);
                    Utils.sendUiCommand(this, "showPasswordError");
                    // Remove overlay
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                    // Not NotAnAccountBackup: the header matched, and the user is told about the password already. The wallet path
                    // would tell the same a second time.
                    return RestoreOutcome.FailedReported;
                }
                bool replaceOld = oldAccountOnDevice;
                if (replaceOld && !oldAccountConfirmed)
                {
                    Directory.Delete(tmpDirectory, true);   // the question can stand for minutes: no opened backup lies on the disk meanwhile
                    return RestoreOutcome.AskFirst;
                }
                /* ALL OR NOTHING (RestoreMoves; run in scripts/csh/S15RestoreTests.cs): each target is checked first, files in the way
                 * are parked, then all files move, and a failure puts all of it back. A wallet file in place that the user was not
                 * asked about is a CONFLICT: nothing is touched, and the text says so. Asked above, it goes aside. The own avatar goes
                 * where the app reads it (getOwnAvatarPath(false)), only from the entry "own_avatar.jpg"; a slot that the backup does
                 * not fill is still cleared. A backup with no Acc tree restores the rest.
                 * The all-or-nothing ENDS at Done: applyRestorePrefs and loadWallet below are not put back by it. A throw there lands
                 * in the catch with restoreCommitted false and reports Failed, with the files in place. */
                if (!Directory.Exists(Path.Combine(tmpDirectory, "Acc")))
                {
                    Logging.warn("restoreAccountFile: the backup carries NO Acc tree - contacts cannot restore from it");
                }
                var moveResult = putInPlace(tmpDirectory, replaceOld, out string? moveFail);
                if (moveResult != RestoreMoves.Result.Done)
                {
                    try { if (Directory.Exists(tmpDirectory)) { Directory.Delete(tmpDirectory, true); } } catch (Exception) { }
                    if (moveResult == RestoreMoves.Result.WalletConflict)
                    {
                        Logging.warn("restoreAccountFile: a wallet file is already in place - nothing was moved");
                        tellNotRestored(true);
                        return RestoreOutcome.FailedReported;
                    }
                    // Not reached with the switch S20G on (chooseStash). If it happens, the text says what it was: nothing moved.
                    if (moveFail == RestoreMoves.StashBusy)
                    {
                        Logging.warn("restoreAccountFile: an earlier restore stash is still in place - nothing was moved");
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                        displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file",
                            SpixiLocalization._SL("intro-restore-stashbusy-text") ?? "This is a Spixi account backup, but it could not be restored: a copy of earlier contacts on this device could not be moved aside. Nothing was changed. Restart Spixi, then try again.",
                            SpixiLocalization._SL("global-dialog-ok") ?? "OK");
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                        Utils.sendUiCommand(this, "removeLoadingOverlay");
                        return RestoreOutcome.FailedReported;
                    }
                    // an IO failure: the log gets the type only (a path holds the address)
                    if (rollbackIncomplete(moveFail))
                    {
                        // never "rolled back" when it was not: the stash is kept (RestoreMoves)
                        Logging.warn("restoreAccountFile: the moves failed and the rollback is INCOMPLETE (" + moveFail + ")");
                    }
                    else
                    {
                        Logging.warn("restoreAccountFile: the moves failed and were rolled back (" + moveFail + ")");
                        if (replaceOld)
                        {
                            tellNotRestored(true);
                            return RestoreOutcome.FailedReported;
                        }
                    }
                    return RestoreOutcome.Failed;
                }
                if (oldAccountConfirmed) Utils.sendUiCommand(this, "wipeLocalState");   // over an old account: onLoad did not push it (a wallet file was there)
                ChatMediaStore.wipe();   // the restored account starts with no thumbnail or voice peaks of an account that was on this device before; never throws, needs no wallet
                SAvatarHeal.restored();

                applyRestorePrefs(pass);   // verified above: only now the preferences change
                pushNewAccountPageDefaults();   // the page defaults of a restored account (one push, before goHome)
                Node.loadWallet(pass);   // the password that verifyWallet accepted: the open does not depend on the stored password
                restoreCommitted = true;          // past this line the account IS restored
                Directory.Delete(tmpDirectory, true);
                File.Delete(source_path);
                IxianHandler.localStorage.accountRestored = true;
                goHome();
                return RestoreOutcome.Restored;
            }catch(Exception e)
            {
                Logging.warn("Exception occured while trying to restore account file: " + e);
                // The clean-up must not become the failure that is reported.
                try { if (Directory.Exists(tmpDirectory)) { Directory.Delete(tmpDirectory, true); } } catch (Exception) { }
                // A throw of one of the two deletes above comes here with the account already in place: go Home, report no failure.
                if (restoreCommitted)
                {
                    IxianHandler.localStorage.accountRestored = true;
                    goHome();
                    return RestoreOutcome.Restored;
                }
                /* The header decides which failure this is. Before it matched, the file was
                 * simply not ours; after it matched, an account restore genuinely failed. */
                return headerMatched ? RestoreOutcome.Failed : RestoreOutcome.NotAnAccountBackup;
            }
        }

        /* The first part of the fence in restoreAccountFile: a PLAIN RELATIVE name. Each segment is a real name; no root, no drive.
         *   · ".." leaves the folder; "." and "" (a doubled or last separator) are no names;
         *   · a rooted name replaces the root (Path.Combine drops its first argument when the second one is rooted);
         *   · ":" names a drive on Windows.
         * Each segment is tested whole. Both separators split the name: the platform's, and "/". */
        private static bool isPlainRelativeEntry(string relative)
        {
            if (string.IsNullOrEmpty(relative))
            {
                return false;
            }
            if (Path.IsPathRooted(relative) || relative.IndexOf(':') >= 0)
            {
                return false;
            }
            string[] segments = relative.Split(Path.DirectorySeparatorChar, Path.AltDirectorySeparatorChar);
            foreach (string segment in segments)
            {
                if (segment.Length == 0 || segment == "." || segment == "..")
                {
                    return false;
                }
            }
            return true;
        }

        private bool restoreWalletFile(string source_path, string pass)
        {
            // TODO add file header
            string target_filepath = Path.Combine(Config.spixiUserFolder, Config.walletFile);
            WalletStorage ws = new WalletStorage(source_path);
            if (!ws.verifyWallet(source_path, pass))
            {
                Utils.sendUiCommand(this, "showPasswordError");
                // Remove overlay
                Utils.sendUiCommand(this, "removeLoadingOverlay");
                return false;
            }
            else
            {
                if (oldAccountOnDevice)
                {
                    if (!oldAccountConfirmed)
                    {
                        askThenReplace(false, () => restoreOverOldAccount(pass));
                        return false;
                    }
                    if (!replaceWithWalletFile(source_path))
                    {
                        return false;
                    }
                }
                else
                {
                    File.Move(source_path, target_filepath); BackupPage.forgetDate();
                }
                if (oldAccountConfirmed) Utils.sendUiCommand(this, "wipeLocalState");   // as the account restore above
                ChatMediaStore.wipe();   // as the account restore above: nothing kept of an older account
                SAvatarHeal.clear();
                applyRestorePrefs(pass);   // verified above: only now the preferences change
                pushNewAccountPageDefaults();   // the page defaults of a restored account (one push, before goHome)
                Node.loadWallet(pass);   // the verified password (as the account restore above)
            }
            goHome();
            return true;
        }

        private void proceed(string pass)
        {
            /* VERIFY FIRST: Node.loadWallet(pass) opens the wallet with the typed password, and only a password that opened it is
             * stored (below). A password change that was cut off leaves a whole copy beside the file, which opens with the password
             * of before: that is the second try. */
            string walletPath = Path.Combine(Config.spixiUserFolder, Config.walletFile);
            takeBackCutOffReplace();   // a roll-back that could not finish in this run: the account opens with its own contacts
            bool wallet_decrypted = Node.loadWallet(pass)
                || (WalletPassChange.takeBack(walletPath, pass, (file, p) => new WalletStorage(file).verifyWallet(file, p)) && Node.loadWallet(pass));

            if (wallet_decrypted == false)
            {
                displaySpixiAlert(SpixiLocalization._SL("intro-retry-invalidpassword-title"), SpixiLocalization._SL("intro-retry-invalidpassword-text"), SpixiLocalization._SL("global-dialog-ok"));

                // If too many wrong attempts, throw the user to the launch screen, allowing creation or restoration of wallet
                attempts++;
                if(attempts > Config.encryptionRetryPasswordAttempts)
                {
                    // A view switch, not a second page. On welcome, create and restore refuse while a wallet is LOADED; for a wallet
                    // file that did not open they ask first and put it aside.
                    switchView("welcome");
                }

                // Remove overlay
                Utils.sendUiCommand(this, "removeLoadingOverlay");

                return;
            }

            WalletPassChange.drop(walletPath);   // the file itself opened
            WalletPassStore.write(pass);   // it opened the wallet above; a false answer is logged inside (the next cold start asks again)
            goHome();
        }

        /* Home is pushed first, and only THEN this page goes: this page is the root of the NavigationPage, and RemovePage on a root
         * that is still on the screen is refused (removePage would then dispose a page that stays in the stack). */
        private void goHome()
        {
            /* Core makes the contacts folder at the start of the process only; Delete account, a create that put an old account aside and a
             * restore without contacts leave none. Every new account comes through here. */
            try { Directory.CreateDirectory(Path.Combine(Config.spixiUserFolder, "Acc")); } catch (Exception ex) { Logging.warn("goHome: the contacts folder was not made (" + ex.GetType().Name + ")"); }
            MainThread.BeginInvokeOnMainThread(async () =>
            {
                await Navigation.PushAsync(HomePage.Instance(true), Config.defaultXamarinAnimations);
                removePage(this);
            });
        }
    }
}
