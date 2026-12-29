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
    /* ★ N75 (#391): THE LAUNCH FLOW IS ONE PAGE.
     *
     * It used to be four: LaunchPage (welcome) → LaunchCreatePage → LaunchRestorePage,
     * plus LaunchRetryPage as its own cold-start root. Every one of them built its own
     * WebView and loaded its own copy of the SAME generated document (intro.html,
     * intro_new.html, intro_restore.html, intro_retry.html — one source, four outputs),
     * so each step cost a full document parse plus a native page push. That is the
     * flicker Damir reported, and the redesigned shell already held every view.
     *
     * So this page hosts them all and switches IN PLACE:
     *   · the shell switches itself on a CTA and tells us which view it moved to
     *     (ixian:create / ixian:restore / ixian:back) — we only track it, for the
     *     hardware back button;
     *   · we can drive it the other way with the setLaunchView push (the retry
     *     lockout falls back to welcome);
     *   · the FIRST view rides a generatePage carrier (*SL{LaunchBootView}) so a cold
     *     unlock paints the retry view on its first frame instead of flashing welcome.
     *
     * The four verb sets were disjoint and moved here verbatim — in particular the
     * create/restore/proceed password parses are UNCHANGED (see the guardrail comment
     * on ixian:create: below; existing wallets were encrypted under today's parse).
     *
     * ★ N76 (#391): the onboarding tail (OnboardPage) is gone with this batch — create
     * and restore now land straight in the app.
     * ★ N72 (#391): the welcome appearance picker is gone — the whole launch flow is
     * fixed dark in both themes, so the pick changed nothing the user could see.
     */
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class LaunchPage : SpixiContentPage
    {
        private bool acceptedTerms = false;
        private int attempts = 0;               // wrong unlock attempts (retry view)

        // Which view the shell is showing. C# only needs this for the hardware back
        // button; the shell owns the actual switch.
        private string currentView = "welcome";
        /* ★ #614: does the launch shell currently have an overlay up? Pushed by the shell,
         * absolute (never a toggle), and re-synced by `launchBack` on every press so a
         * stale `true` heals itself rather than latching the back button off. */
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
                // Legacy behaviour, kept: a fresh install starts in English and the
                // welcome language pill changes it from there. NOT applied to the retry
                // entry — that account already has a language, and resetting it to
                // en-us on a cold unlock would be a silent language change.
                string lang = "en-us";
                if (SpixiLocalization.loadLanguage(lang))
                {
                    Preferences.Default.Set("language", lang);
                }
            }

            loadIntro();
        }

        // ONE document, ONE WebView. The boot view rides a generatePage carrier so it
        // is substituted into the very first frame (the devMode carrier grammar, #314).
        private void loadIntro()
        {
            setCurrentView(currentView);
            loadPage(webView, "intro.html");
        }

        /* ★ review MINOR-2: the boot carrier is re-registered on EVERY view change, not
         * only in the constructor. reload() and reloadAllPages() re-run generatePage at any
         * time (an OS theme flip does exactly that since N66), and a stale carrier would
         * re-boot the shell on WELCOME while this field still said "create" — after which
         * setLaunchView early-returns on an unchanged view and one hardware back does
         * nothing. Cheap: it is a dictionary write. */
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
            /* ★ S15 (O-04, #1293): no wallet file on this device = no live account, so every spixi.* key in the shared
             * WebView store is a leftover (an old wipe, a half restore) that a create or restore would inherit. Clear it
             * HERE, at the launch page's own load — long before any create / restore navigates away (a push queued just
             * before goHome could die with this page's WebView), and never on a failed restore's account, because a
             * failed restore leaves no wallet either. The retry view and LockPage's "change" path keep their store: a
             * wallet file exists there (the store belongs to that live account). The existing push, no new verb. */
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
            // #797: cancel first. A throw in a branch must not leave an ixian: navigation for the WebView to load.
            e.Cancel = true;

            /* ★ review MAJOR-2: DISPATCH on the verb anchored at its start, never on a
             * Contains() over the whole URL. Four pages used to own one verb set each, so
             * no precedence existed between them; in one page a Contains("ixian:create:")
             * test runs BEFORE the restore and unlock branches and matches a PASSWORD that
             * happens to contain that literal — a restore would have generated a brand-new
             * wallet with an EMPTY password instead of restoring. Anchoring kills the whole
             * class, for every current and future launch verb.
             * ⚠ The PARSES below still slice `current_url` exactly as they always did
             * (IndexOf for create, Split for restore and proceed). That is deliberate: the
             * guardrail on this file is that existing wallets were encrypted under TODAY'S
             * decode-and-parse behaviour, so only the branch SELECTION changes here. For
             * every legitimate payload the two agree byte for byte. */
            int verb_start = current_url.IndexOf("ixian:", StringComparison.Ordinal);
            string verb = verb_start >= 0 ? current_url.Substring(verb_start) : current_url;

            /* ★ F-2 (#395/#399) INSTRUMENTATION — Damir asked for this instead of a guess.
             * Hardware back exits the app from create/restore while the view switch and the
             * topbar Back both work, so either the verb never arrives or the field is reset
             * later. One line here answers it in one F5 (the N65 precedent).
             * ★ SECURITY: log the verb NAME ONLY. Three of the verbs on this page carry a
             * WALLET PASSWORD (ixian:create:<nick>:<pass> · ixian:restore:<pass> ·
             * ixian:proceed:<pass>) and ixian.log is a file the user SHARES with the
             * engineer from Account → Developer. Cut at the second ':' — never the payload,
             * never the nickname, never the URL. */
            logVerbName(verb);

            // The bare view verbs are matched with Equals, the payload verbs with
            // StartsWith on the anchored verb.
            if (current_url.Equals("ixian:introload", StringComparison.Ordinal))
            {
                onLoad();
            }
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
                // The shell already switched back to welcome — this only keeps us in step.
                trackView("welcome");
            }
            /* ★ F-2 (#399): THE view report. The shell now tells us from its ONE switch
             * point (`show()` in launch-shell.js), so every way a view can move is covered —
             * the welcome CTAs, the form Back controls, the retry lockout, anything later.
             * The three bare verbs above are KEPT: they cost nothing, and a stale built
             * intro.html (the #288 class) still tracks create/restore/back through them.
             * Dispatched on the ANCHORED verb, like every payload verb (#393 MAJOR-2), and
             * the value is clamped to the four views we know — this field decides whether
             * the hardware back button is swallowed, so it never takes an arbitrary string. */
            /* ★ #614: the shell tells us when it has a sheet open (Terms / Privacy, the
             * language picker), so hardware back closes that first instead of changing the
             * view underneath it — the route every other shell has had since #225. */
            else if (verb.StartsWith("ixian:launchoverlay:", StringComparison.Ordinal))
            {
                shellOverlayOpen = verb.EndsWith(":1", StringComparison.Ordinal);
                e.Cancel = true;
                return;
            }
            else if (verb.StartsWith("ixian:view:", StringComparison.Ordinal))
            {
                string v = verb.Substring("ixian:view:".Length);
                if (v == "welcome" || v == "create" || v == "restore" || v == "retry")
                {
                    // ★ #614: a view change closes whatever was open with it (the shell
                    // rebuilds the view), so the flag must not survive into the new view.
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
                /* ★ S9 A3 #1246 (🟡 NEW verb; Launch had no link path): the language note's "Report a translation problem" —
                 * a language CODE only; C# validates it against the app's languages and builds the mailto itself
                 * (Utils.openTranslationReport → the one external-open gate, MailCompose kind). No password-bearing verb is
                 * touched: dispatched on the anchored verb like every payload verb here (#393 MAJOR-2). */
                Utils.openTranslationReport(verb.Substring("ixian:reportTranslation:".Length));
            }
            else if (current_url.StartsWith("ixian:language:", StringComparison.Ordinal))
            {
                string lang = current_url.Substring("ixian:language:".Length);
                /* ★ A-1 walk: fenced for the FILESYSTEM op, not for a secret — this URL
                 * carries a language code only. loadLanguage reads a dictionary file and
                 * loadIntro regenerates the document through generatePage/localizeHtml, and
                 * #768 showed that leg can fail. Without the fence one failed write kills
                 * the whole navigation handler for the rest of the page's life. */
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
                // #334 L5: "global -dialog-ok" (stray space) resolved to null → fixed key.
                displaySpixiAlert(SpixiLocalization._SL("intro-new-emptynick-title") ?? "Nickname required", SpixiLocalization._SL("intro-new-emptynick-text") ?? "Please enter a nickname to continue.", SpixiLocalization._SL("global-dialog-ok") ?? "OK");   // loop: hidden-locale fallback
            }
            else if (verb.StartsWith("ixian:create:", StringComparison.Ordinal))
            {
                // #334 L2: single IndexOf slice. The old parse rebuilt the password via
                // split[1].Replace(nick + ":", "") — Replace removes ALL occurrences, so a
                // password containing "<nick>:" (nick "bob", pass "xbob:y") was silently
                // corrupted to "xy" at CREATE time, while unlock/restore use the raw
                // remainder → the wallet was encrypted under a password the user can never
                // re-enter (silent lockout). Slice on the FIRST ':' only: nick = the text
                // before it, password = the raw remainder, separator chars and all —
                // matching the unlock (ixian:proceed:) and restore (ixian:restore:)
                // remainder semantics. Behavior-identical for every payload the redesigned
                // shell can emit (it gates colon-nicks and "<nick>:"-containing passwords,
                // launch-shell.js).
                // ⚠ GUARDRAIL: do NOT change the HttpUtility.UrlDecode above and do NOT
                // "harmonize" the unlock/restore parse paths — existing wallets were
                // encrypted under passwords produced by TODAY'S decode+parse behavior;
                // a unilateral decode/parse change there is a lockout vector. N75 moved
                // all three parses into this one file WITHOUT touching them, for exactly
                // that reason.
                string payload = current_url.Substring(current_url.IndexOf("ixian:create:", StringComparison.Ordinal) + "ixian:create:".Length);
                int sep = payload.IndexOf(':');
                string nick = sep >= 0 ? payload.Substring(0, sep) : payload;
                string pass = sep >= 0 ? payload.Substring(sep + 1) : "";

                // Create the account
                // ★ A-1: fenced. The parse above is total (StartsWith proved the literal is
                // present, and both Substring indexes come from it), so the call is the only
                // statement in this branch that can throw.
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

                /* ★ W14 (#348, Damir's call): the SAME guard create already has.
                 * Delete-account now routes to the welcome screen and deliberately KEEPS
                 * the wallet, so a live wallet can sit behind onboarding for the first
                 * time. Create refuses in that state (onCreateAccount below); Restore
                 * had no equivalent check, so it was the one door that would have run
                 * over the wallet the user had just chosen to keep.
                 * Same honest alert, same shape, same strings as Create. */
                if (IxianHandler.getWalletList().Count > 0)
                {
                    /* D-7 (#371): RESTORE gets its OWN copy. The Create message
                     * ("restart to continue with it") answers a question the
                     * restoring user did not ask and names no way forward — one
                     * dangerous door had become zero doors. This one names the
                     * path out (findings §D-7, correct regardless of D-6). */
                    displaySpixiAlert(SpixiLocalization._SL("intro-restore-walletexists-title") ?? "Account already on this device",
                        SpixiLocalization._SL("intro-restore-walletexists-text") ?? "An account already exists on this device. To use it, restart Spixi. To restore a different account: restart Spixi, open Account › Delete data… › Delete account, then open Restore again.",
                        SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                    e.Cancel = true;
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                    return;
                }

                string password = split[1]; // Todo: secure this
                /* ★ S20G P0 (2) (flag S20G, P30): ASK FIRST. No wallet is loaded here (the W14 guard above), yet the
                 * user folder can still hold the contact list of an account whose wallet file is missing (Damir's PC:
                 * wallet.ixi renamed away, 25 contacts on disk) — a restore replaces it. A native two-button alert;
                 * Cancel = nothing changes (the overlay is released, the staged file stays). Asked once per staged
                 * file (a wrong-password retry does not ask again; onSelectFile re-arms it).
                 * ★ #46 r1 (A-3): not while a wallet FILE is still on disk (a lockout → welcome): that restore is a
                 * WalletConflict and replaces nothing. */
                if (SpixiFlags.S20G && !restoreReplaceConfirmed && S20GRules.needsReplaceConfirm(Config.spixiUserFolder, Config.walletFile))
                {
                    runFencedVerb("ixian:restore:", () => confirmReplaceThenRestore(password));   // A-1: fenced like every password call (gate 15)
                    return;
                }
                // ★ A-1: fenced. onRestore reads the staged file, decrypts it, extracts an
                // archive and moves files — every one of those can throw, and the URL that
                // reaches the iOS catch would carry this password.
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
                // ★ A-1: fenced. proceed opens and decrypts the wallet file, so a corrupt
                // or locked wallet.ixi is a live throw path on the ONE verb a user retypes
                // until it works.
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

        /* Hardware back. The form views used to be separate pages, so back popped one;
         * now it walks the view back to welcome inside the same document. On welcome
         * (and on a cold-unlock retry, which is the root page) we fall through to the
         * default — leaving the app, exactly as before. */
        /* ★ F-2 SECURITY-SAFE instrumentation. Returns the verb NAME with no payload:
         * "ixian:create:bob:hunter2" logs as "ixian:create:". Anything that is not an
         * ixian: verb is reported by shape only, never by content — this method's input
         * comes off a WebView navigation URL, and DevPage renders ixian.log and offers it
         * through the share sheet (the #385 NIT-3 rule). */
        /* ★ SECURITY (handover sweep A-1): the FENCE for the branches that carry a
         * plaintext wallet password.
         * onNavigating has no outer try, so a managed throw from ixian:create:,
         * ixian:restore: or ixian:proceed: unwinds out of this handler and into the iOS
         * navigation delegate, whose tail catch logs the WHOLE navigation URL
         * (Platforms/iOS/iOSWebViewHandler.cs, SecureNavigationDelegate.DecidePolicy).
         * DevPage renders ixian.log and offers it through the share sheet, so that one
         * line publishes the user's wallet password. The fence stops the throw inside the
         * branch, before it can reach that catch.
         * WHAT THE CATCH MAY SAY: the verb NAME and the exception TYPE. Never the URL.
         * Never ex.Message — an exception message repeats the value that caused it, and on
         * this page that value is the password. This is the logVerbName rule below.
         * WHAT THE CATCH MUST DO: release the shell. The create and restore forms show an
         * indefinite morph, and only removeLoadingOverlay re-enables them, so swallowing a
         * throw without this call would trade a leak for a dead form (#334 L1). The
         * release is itself fenced, because it must never re-throw into the handler. */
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
                    // best effort only — the release must not become a second throw
                }
            }
        }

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
                // belt: only the fixed alphabet our own verbs use ever reaches the log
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
                // instrumentation must never break the dispatch it observes
            }
        }

        protected override bool OnBackButtonPressed()
        {
            /* ★ F-2: the OTHER half of the answer. If this line never appears in the log
             * when back is pressed, the handler is not reached at all and the field is
             * innocent; if it appears with the wrong view, the report is the problem. */
            Logging.info("LaunchPage back: view=" + currentView + " overlay=" + shellOverlayOpen);
            if (shellOverlayOpen)
            {
                // ★ #614: one level at a time — the sheet closes, the view stays put.
                Utils.sendUiCommand(this, "launchBack");
                return true;
            }
            if (currentView == "create" || currentView == "restore")
            {
                switchView("welcome");
                return true;
            }

            /* ★★ #585, THE BELT. The defect is that the wiped account's HomePage used to be
             * left underneath this page (SettingsPage.goToWelcome now removes it), and back
             * at `welcome` fell through to base, popped this page and revealed it —
             * connecting forever on an account that no longer exists.
             * Independently of that fix: while NO WALLET IS LOADED there is nothing behind
             * this page worth showing, on any path that reaches here. Swallow back, exactly
             * as the create/restore views do. A wallet-less app that pops its launch screen
             * has nowhere honest to land. */
            /* ⚠ round-2 MINOR-1: "no wallet" ALONE traps the user. On a fresh install and
             * on the retry view this page IS the navigation root (App.xaml.cs), and back
             * there is how you leave the app — swallowing it made the first screen of the
             * app inescapable. The property the belt actually wants is "there is something
             * behind me", and after a wipe the stack is exactly [HomePage, LaunchPage]. */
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
                await displaySpixiAlert(SpixiLocalization._SL("intro-new-avatarerror-title") ?? "Could not set the avatar", ex.ToString(), SpixiLocalization._SL("global-dialog-ok") ?? "OK");   // loop: hidden-locale fallback
                return;
            }

            Utils.sendUiCommand(this, "loadAvatar", Utils.imageToDataUri(file_path));   // X1
        }

        // #334 L1: every failure path must ALSO push removeLoadingOverlay — the shell's
        // create submit disables the form + shows an indefinite morph (launch-shell.js
        // submit/launchCtrl) and only ctrl.fail (wired to removeLoadingOverlay in
        // launch.html) re-enables it. A native alert alone left the form dead forever.
        private void showCreateFailed(bool nothingChanged = false)
        {
            MainThread.BeginInvokeOnMainThread(() => {
                // loop MINOR (hidden locales): _SL returns NULL under the 5 hidden
                // OS-culture locales (cn/id/it/ja/lt, #258) — an English fallback
                // beats an information-free empty dialog (Node.cs #334 posture).
                displaySpixiAlert(SpixiLocalization._SL("intro-new-walleterror-title") ?? "Could not create account",
                    nothingChanged ? SpixiLocalization._SL("intro-oldaccount-failed-text") ?? OldAccountStays
                        : SpixiLocalization._SL("intro-new-walleterror-text") ?? "Something went wrong while creating your account. Please try again.",
                    SpixiLocalization._SL("global-dialog-ok") ?? "OK");
                Utils.sendUiCommand(this, "removeLoadingOverlay");
            });
        }

        public void onCreateAccount(string nick, string pass)
        {
            // #334 L5 (optional leg): Node.generateWallet conflates "a wallet already
            // exists" (getWalletList().Count != 0, Node.cs:273) with real generation
            // failure — distinguish the exists case up front with its own honest alert.
            // Same-thread read Node.generateWallet itself performs; trivially safe here.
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
                // #334 L1: the whole body is fenced — an unhandled exception AFTER
                // generateWallet previously wedged the shell with no alert at all;
                // wake locks now release on every path (finally).
                bool wake_lock_sd = false;
                bool wake_lock_p = false;
                try
                {
                    // Aquire the wake lock
                    wake_lock_sd = SPowerManager.AquireLock("screenDim");
                    wake_lock_p = SPowerManager.AquireLock("partial");

                    if (makeWallet(replaceOld, pass, out bool nothingChanged))
                    {
                        /* ★ S15 #46 r1 (R2 m-2): a NEW wallet has no live store. onLoad's O-04 push runs only when no wallet
                         * file exists, so the retry view → welcome → Create over a stale wallet file kept the old spixi.*
                         * keys; clear them here, before the navigation is posted (the same queue, so it runs first). */
                        Utils.sendUiCommand(this, "wipeLocalState");
                        ChatMediaStore.wipe();   // ★ photo1a review round 1 (F2): a NEW account starts with no kept thumbnail or peaks of whatever was on this device before (a create over a stale wallet; never throws)
                        SAvatarHeal.clear();
                        IxianHandler.localStorage.nickname = nick;
                        IxianHandler.localStorage.writeAccountFile();

                        Preferences.Default.Remove("lockenabled");
                        DefaultsRules.writeNewAccount(SpixiFlags.DefaultAppLockOn, SpixiFlags.DefaultPayConfirmOn, SPayments.paymentAuthSupported(), SPayments.PAYMENT_AUTH_PREF);   // ★ defaultsb (#1750)
                        pushNewAccountPageDefaults();   // ★ fixb4 (#1750): the page defaults of a new account (one push, before the navigation below)
                        Preferences.Default.Remove("walletpass");   // ★ A-13 (#1245): the `waletpass` typo removed a key nothing ever wrote (none at 0e85a4b8 either)
                        /* ★ N12 (#383), amended by N76 (#391): a CREATE is not a restore.
                         * Clearing the reminder stamp is what ARMS the first-asset backup
                         * nudge (HomePage.displayBackupReminder): absent stamp + no asset =
                         * silence, absent stamp + the first contact/message/incoming balance
                         * = the nudge, once. onRestore SETS the stamp instead, so a failed
                         * restore followed by a create must not inherit it. */
                        Preferences.Default.Remove("backupReminderTimestamp");
                        /* ★ #456 (Damir): a wallet GENERATED on this device cannot have
                         * history behind it, so the blockchain-scan row on the wallet tab
                         * is noise for it — there is nothing to find. Nothing else in the
                         * app can tell a new wallet from a restored one: both start with
                         * empty block storage at CoreConfig.bakedBlockHeight, and the only
                         * existing restore flag (LocalStorage.accountRestored) is consumed
                         * inside Node.preStart, before HomePage exists. So the create site
                         * records it, the restore site clears it, and delete-account clears
                         * it with the rest. Absent = the old behaviour, which is the right
                         * way for this to degrade on an upgraded install. */
                        Preferences.Default.Set("walletCreatedHere", "1");

                        /* ★ S16 L8 (#1312, #909): the new wallet's password, through the store (secure + verified with the
                         * flag on, never plaintext; the legacy Set with it off). A false return is logged inside; the create
                         * goes on and the next cold start asks the password once (the retry view). */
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
                        showCreateFailed(nothingChanged);   // #334 L1: alert + shell release
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("Exception in account creation: " + ex);
                    showCreateFailed();       // #334 L1: no silent wedge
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

        // Shows a file picker to select the wallet file
        /* ★ S20G P0 (2): the user said "Restore" to the replace question for the file staged now — a wrong-password retry
         * of the same file does not ask again. Re-armed when a new file is staged (onSelectFile). */
        private bool restoreReplaceConfirmed = false;

        /* ★ S20G P0 (2): the replace question, then the restore. Awaited on the main thread like the other confirms: the
         * branch above runs on it (WebView Navigating), the helper posts the alert there, and the continuation comes back
         * there — onRestore runs on the same thread as before. The password is passed through, never logged (the fence
         * logs the exception TYPE only). The 4-argument displaySpixiAlert returns null when it could not post the alert:
         * that is a Cancel. */
        private async void confirmReplaceThenRestore(string password)
        {
            /* ★ #46 r1 (A-N1): an async void — the WHOLE body sits in one try, so nothing can escape to the main-thread
             * context (an unhandled throw there ends the app); the type only in the log (the password is in scope). */
            try
            {
                bool replace = false;
                try
                {
                    Task<bool> ask = displaySpixiAlert(
                        SpixiLocalization._SL("intro-restore-replace-title") ?? "Replace the contacts on this device?",
                        SpixiLocalization._SL("intro-restore-replace-text") ?? "This device still has contacts from an account whose wallet file is missing. Restore replaces them with the contacts in the backup. A copy of the current contacts is kept in the Spixi data folder.",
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

        private async void onSelectFile()
        {
            byte[] _data = null;
            // #334 L7: the shell previously displayed the STAGING filename
            // ("wallet.ixi.tmp") — surface the picked file's real display name
            // (SpixiImageData.name, filled by every platform SFilePicker) instead;
            // the staging path stays the fallback when a platform leaves it null.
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

            restoreReplaceConfirmed = false;   // ★ S20G P0 (2): a new file → the replace question is asked again
            oldAccountConfirmed = false;       // and the old account question
            // #334 L7: push the picked display name (shell baseName() handles a bare
            // filename unchanged); the staging path only when no name was available.
            Utils.sendUiCommand(this, "setUploadedFileName", pickedName ?? filepath);
        }

        /* ★ A-13 (#1245): the restore's preference writes, run ONLY after the wallet verified (both restore paths call
         * this right before Node.loadWallet(pass) — ★ S16: which opens with the verified password, not a stored one). A
         * wrong-password restore used to clear `lockenabled` and overwrite the stored password before any check; now it
         * leaves every preference and the store untouched. */
        private static void applyRestorePrefs(string pass)
        {
            Preferences.Default.Remove("lockenabled");
            DefaultsRules.writeNewAccount(SpixiFlags.DefaultAppLockOn, SpixiFlags.DefaultPayConfirmOn, SPayments.paymentAuthSupported(), SPayments.PAYMENT_AUTH_PREF);   // ★ defaultsb (#1750)

            /* ★ N12 (#383, Damir 2026-08-18): "when restoring an account, we shouldn't
             * nudge the user to back up immediately, since it's restoring from backup."
             * The onboarding tail carried one of those two nudges and is gone (N76), so
             * only this leg is left: displayBackupReminder fires as soon as
             * backupReminderTimestamp is absent AND the account holds a real asset — and
             * a restored account holds its contacts from the first tick. Seeding the
             * stamp here starts the 30-day period (Config.backupReminder) at the restore,
             * which is exactly "don't ask someone who just restored from a backup".
             * Existing key, existing period — nothing new. */
            Preferences.Default.Set("backupReminderTimestamp", Clock.getTimestamp().ToString());
            /* #456: a RESTORE may carry years of history. Clear the create marker here —
             * this leg runs for BOTH restore paths (the account zip and the bare wallet
             * file; ★ A-13: after each one verified), so neither can inherit it from an
             * earlier create on the same device. */
            Preferences.Default.Remove("walletCreatedHere");

            // ★ S16 L8 (#1312): through the store (verified secure write with the flag on); a false return is logged inside.
            WalletPassStore.write(pass);
        }

        /* ★ fixb4 (items 3 + 4, ruling 1750; contract-fixb4 § 3; PageDefaultsRules.cs): the two WebView-store defaults of a NEW
         * account — P1 "Load pictures and GIFs" Off, and A9 "List density" Compact on the desktop only. Called from the three
         * new-account sites ONLY (the create body right after the defaultsb new-account write, and both restore paths after
         * applyRestorePrefs — after the verify); never from proceed, onLoad, the retry view or a start path. Two FIXED digits
         * ("1"/"0") from two switches and the platform test of HomePage.isDesktopPlatform (WinUI or MacCatalyst); both 0 = no
         * push (the old path). The push goes through sendMessage on THIS page before the caller posts its navigation to Home, so
         * it is evaluated first (the wipeLocalState ordering of the create body). Never throws: a throw is logged by its exception
         * TYPE only and the create / restore goes on. ★ review round 1 (reader S MINOR-1): when the push turns P1 Off, C#'s own
         * mirror of P1 (SAutoDownload.loadPictures) is written Off as well — a fixed value; with the switch off nothing is written. */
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
                        SAutoDownload.loadPictures = false;   // ★ fixb4 r1: C#'s mirror of P1 Off too (the auto-download decision reads it); the setter logs a failure by TYPE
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
            /* ★★ #565 residual (Damir): "not an account backup" and "an account backup
             * that failed mid-restore" were the SAME return value, and both fell through
             * to the bare-wallet path. That fall-through is right for the first and wrong
             * for the second, because by then the header has already matched and
             * `source_path` has been OVERWRITTEN with the raw zip bytes — so
             * restoreWalletFile verifies a zip as a wallet, fails, and reports a PASSWORD
             * ERROR for what was actually a disk or extraction failure. The user retypes
             * a correct password for as long as they can bear it.
             * Three outcomes now, and only one of them falls through. */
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
                    /* The file WAS an account backup, proved by its header. Say what went
                     * wrong (#334 L1: never a silent wedge, never a wrong reason) and stop.
                     * The bare-wallet path must NOT run: an account backup is not a wallet
                     * file, so it would fail verification and report "wrong password" for a
                     * disk or extraction fault. (Since review MAJOR-3 the envelope is no
                     * longer destroyed, so a retype with the same file is now possible —
                     * this branch stops the WRONG REASON, not a lost file.) */
#pragma warning disable CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                    displaySpixiAlert(SpixiLocalization._SL("intro-restore-file-error-title") ?? "Could not read the backup file", SpixiLocalization._SL("intro-restore-account-failed-text") ?? "This is a Spixi account backup, but it could not be restored. Check the free space on this device, then try again with the original backup file.", SpixiLocalization._SL("global-dialog-ok") ?? "Ok");
#pragma warning restore CS4014 // Because this call is not awaited, execution of the current method continues before the call is completed
                    Utils.sendUiCommand(this, "removeLoadingOverlay");
                    return false;

                case RestoreOutcome.NotAnAccountBackup:
                default:
                    // A bare wallet file (or the wrong password, which cannot be told
                    // apart before the header). The wallet path owns both, unchanged.
                    restoreWalletFile(source_path, pass);
                    return true;
            }
        }

        /* #565 residual: the three ways a restore can end. `NotAnAccountBackup` is the
         * only one that may fall through to the bare-wallet path. */
        /* ★ S15 (#1297): where RestoreMoves parks stale targets during a restore; deleted on success and on rollback,
         * and by the account wipe (SettingsPage.wipeEverything) — it can only hold this device's own stale account files.
         * ★ S20G P0 (1) (flag S20G): on success a NON-EMPTY stash is no longer deleted — keepPreviousContacts renames it
         * to restore-previous/<yyyyMMdd-HHmmss> (the wipe deletes those too; #46 r1 A-2: one fixed parent). */
        internal const string RestoreStashFolder = "tmp_restore_prev";

        /* ★ S20G P0 (1): keep what the restore parked (the previous Acc tree, account.ixi, own avatar) in a dated folder in
         * the user folder. Fixed words + a count in the log — no path, no address. A failure logs the exception TYPE and
         * leaves the stash where it is (never deleted; the next restore tries to keep it first and, if that fails again,
         * parks into a fresh stash instead — #46 r1 A-1, S20GRules.chooseStash). */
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

        /* ★ S20G #46 r1 (A-2): the kept contact lists stay on THIS device — iOS / Mac Catalyst flag their one parent
         * (restore-previous/) excluded from the iCloud / Finder backup, the SLocalOnlyStore way (Android excludes it in
         * backup_rules.xml + data_extraction_rules.xml; Windows has no device backup). Set every time a restore touched
         * it (cheap; a folder restored without the flag is healed). Never throws; a type-only log. */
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

        private enum RestoreOutcome
        {
            NotAnAccountBackup,
            Restored,
            Failed,
            /* An account backup whose inner wallet did not verify. The method has ALREADY
             * shown the password error and released the shell, so the caller must not
             * speak over it with a second, wrong reason. */
            FailedReported,
            /* The backup opened with its password and an old account is on the device: the user decides first. Nothing moved. */
            AskFirst,
        }

        private RestoreOutcome restoreAccountFile(string source_path, string pass)
        {
            // TODO add file header
            string tmpDirectory = Path.Combine(Config.spixiUserFolder, "tmp_zip");
            // #565 residual: declared OUTSIDE the try so the catch can tell the two
            // failure kinds apart (see the note at the header check).
            bool headerMatched = false;
            /* round-2 MINOR-2: set once the wallet and the Acc tree are actually in place.
             * A throw in the CLEANUP after that point must not report a failed restore for
             * an account that is already installed. */
            bool restoreCommitted = false;
            try
            {
                if(Directory.Exists(tmpDirectory))
                {
                    Directory.Delete(tmpDirectory, true);
                }
                /* round-2 MINOR-3: a process killed between writing the scratch archive and
                 * its finally leaves the DECRYPTED account zip on disk, and nothing later
                 * knows the name. Sweep it here, where the name is known. */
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
                    // Wrong password, or not our envelope. Indistinguishable here, and both
                    // belong to the wallet path — which asks for the password honestly.
                    Directory.Delete(tmpDirectory, true);
                    return RestoreOutcome.NotAnAccountBackup;
                }
                byte[] header = UTF8Encoding.UTF8.GetBytes("SPIXIACCB1");
                /* #565 residual: a file SHORTER than the header is not an account backup
                 * either — and reading past its end would throw into the catch, where it
                 * would be reported as a failed account restore instead. */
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
                /* ★ Past this line the file IS an account backup. Every exit from here is a
                 * FAILED ACCOUNT RESTORE, never "not ours": falling through to the
                 * bare-wallet path would verify an account backup as a wallet and report a
                 * password error for a disk or extraction fault. */
                headerMatched = true;
                byte[] zipFileBytes = decrypted.Skip(header.Length).ToArray();
                /* ★★ review MAJOR-3 (#565 residual): DO NOT CONSUME THE STAGED FILE.
                 * This used to write the zip bytes OVER `source_path` (wallet.ixi.tmp).
                 * The inner wallet is verified AFTER that, so one mistyped password
                 * destroyed the envelope: the retry then decrypted a raw zip, fell through
                 * to the bare-wallet path, and reported "wrong password" for the CORRECT
                 * password — forever, with nothing on screen saying to pick the file again.
                 * The zip goes to its own scratch file, and the staged envelope survives
                 * every failure so a retype can succeed. */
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
                /* ★ #565 (Damir, A2 walk): heal WINDOWS-MADE backups on Unix platforms.
                 * BackupPage used to write zip entries with the PLATFORM separator, so a
                 * backup made on the PC carries names like "Acc\xxx\file" — and
                 * extraction on Android/iOS creates FILES with backslashes in the name
                 * instead of the Acc tree. Rehome them so old backups restore fully. */
                /* ★★ SECURITY (handover sweep H-1): this loop is a ZIP-SLIP unless it is
                 * fenced. ZipFile.ExtractToDirectory blocks a "/" traversal, but on Android,
                 * iOS and MacCatalyst a "\" is an ordinary filename character. A crafted
                 * entry named "..\wallet.ixi\x" therefore survives extraction as ONE legal
                 * file, and the rehome below turns that name into a REAL path outside
                 * tmp_zip. Path.GetFileName cannot strip it, because on Unix it splits on
                 * "/" only.
                 * Two facts decide the severity, and both must stay true in this comment:
                 *   · the loop runs BEFORE verifyWallet, so the attacker needs only the
                 *     archive password and the SPIXIACCB1 header, never a valid wallet;
                 *   · Directory.CreateDirectory below cannot throw on an existing target,
                 *     so a crafted entry can create a DIRECTORY where a file must go. An
                 *     entry named "..\wallet.ixi\x" makes <spixiUserFolder>/wallet.ixi a
                 *     folder, after which the restore's own File.Move and every future
                 *     account create or restore fail forever. That is the sharper half:
                 *     a permanent denial of service on the wallet path.
                 * The fence is fail-closed. An entry must be a plain relative name, and the
                 * resolved file AND its parent directory must stay under tmp_zip. A refused
                 * entry is skipped and counted. Only the COUNT reaches the log: the name
                 * comes from the archive, and ixian.log is a file the user shares from
                 * Account -> Developer (the #385 NIT-3 rule).
                 * A real Windows-made backup is unaffected. BackupPage writes exactly
                 * "Acc/<address>/<file>", "account.ixi", "own_avatar.jpg" (★ S15 #46 r1; a legacy backup: "avatar.jpg",
                 * never read now) and "wallet.ixi", the
                 * address is base58 and the file names are account.ixi, meta.ixi,
                 * contacts.dat, groups.dat and channels.dat - every segment is a plain
                 * relative name. */
                string fenceRoot = Path.GetFullPath(tmpDirectory);
                if (!fenceRoot.EndsWith(Path.DirectorySeparatorChar.ToString(), StringComparison.Ordinal))
                {
                    // The prefix test compares a DIRECTORY. Without the trailing separator a
                    // sibling folder named "tmp_zip_evil" would pass a "tmp_zip" test.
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
                    // Both tests, and both fail closed. The parent is tested separately
                    // because CreateDirectory runs on it before the file ever moves.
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
                    /* #565 residual: NOT NotAnAccountBackup. The header matched, so this IS
                     * an account backup and source_path already holds the zip — the wallet
                     * fallback would verify a zip as a wallet and report the same password
                     * error a second time, from the wrong layer. */
                    return RestoreOutcome.FailedReported;
                }
                bool replaceOld = oldAccountOnDevice;
                if (replaceOld && !oldAccountConfirmed)
                {
                    Directory.Delete(tmpDirectory, true);   // the question can stand for minutes: no opened backup lies on the disk meanwhile
                    return RestoreOutcome.AskFirst;
                }
                /* ★★ S15 (#1297) — ALL OR NOTHING. The S14 walk (android-s14.txt 13:09:42): with the CORRECT password the
                 * old sequence replaced Acc, moved account.ixi, then threw IO_FileExists on avatar.jpg (a leftover no wipe
                 * ever deleted) → a HALF restore; every retry then threw on account.ixi and showed the "free space" alert.
                 * RestoreMoves (Utils/RestoreMoves.cs, executed in scripts/csh/S15RestoreTests.cs) checks every target first,
                 * parks stale non-wallet targets (no wallet is loaded on this path — the W14 guard in onNavigating), moves
                 * all, and rolls everything back on any failure. An existing wallet target that the user was not asked about is a
                 * CONFLICT: nothing is touched, and the text says so, never "free space". Asked above, it goes aside.
                 * The own avatar goes where the app READS it (Core getOwnAvatarPath(false) = html/Avatars/avatar.jpg), not
                 * the user-folder root that only a restore ever wrote (legacy, baseline 0e85a4b8 — Damir 2026-10-10 picked
                 * the full fix; BackupPage packs the real avatar now). The #565 Acc exists-guards are inside the plan:
                 * a backup with no Acc tree restores the rest.
                 * ★ S15 #46 r1 (MINOR-1): only the new "own_avatar.jpg" entry becomes the own avatar; a legacy backup's
                 * "avatar.jpg" is ignored (pre-S15 behaviour: never shown). (NIT-1) a slot the backup does not fill is
                 * still cleared, so the restored account inherits nothing. (NIT-5) RestoreMoves' all-or-nothing ends at
                 * Done: applyRestorePrefs and loadWallet below run AFTER that boundary and are not rolled back by it — a
                 * throw there lands in the catch with restoreCommitted false and reports Failed with the files in place. */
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
                    /* ★ S20G #46 r1 (A-1): unreachable on the flag path (chooseStash) — if it ever happens, say what it was:
                     * nothing moved (not "rolled back"), and not the "free space" text. */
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
                    // a genuine IO failure, rolled back: the device is as it was; the type only (paths carry the address)
                    if (rollbackIncomplete(moveFail))
                    {
                        // ★ S15 #46 r2 (M-1): never claim "rolled back" when it was not — the stash is kept (RestoreMoves)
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
                ChatMediaStore.wipe();   // ★ photo1a PO-3 / PO-6: the restored account starts with no kept thumbnail or peaks of whatever was on this device before (never throws; needs no wallet)
                SAvatarHeal.restored();

                applyRestorePrefs(pass);   // ★ A-13: verified above — only now the preferences change
                pushNewAccountPageDefaults();   // ★ fixb4 (#1750): the page defaults of a restored account (one push, before goHome)
                Node.loadWallet(pass);   // ★ S16 L8: the password verifyWallet accepted — the open never depends on the store's round trip
                restoreCommitted = true;          // round-2 MINOR-2: past this line the account IS restored
                Directory.Delete(tmpDirectory, true);
                File.Delete(source_path);
                IxianHandler.localStorage.accountRestored = true;
                goHome();
                return RestoreOutcome.Restored;
            }catch(Exception e)
            {
                Logging.warn("Exception occured while trying to restore account file: " + e);
                // #565 residual: the cleanup must not become the reported failure.
                try { if (Directory.Exists(tmpDirectory)) { Directory.Delete(tmpDirectory, true); } } catch (Exception) { }
                /* ★ round-2 MINOR-2: the wallet move, loadWallet, the tmp delete and the
                 * staged-file delete run in that order, so a throw from either DELETE would
                 * have reported "could not be restored" for an account already on disk —
                 * with goHome never called and the user stuck on the restore screen. */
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

        /* ★ SECURITY (handover sweep H-1), part 1 of the fence. The rehomed name must be a
         * PLAIN RELATIVE path: every segment a real name, no root, no drive.
         *   · ".." walks out of the extraction folder;
         *   · "" comes from a doubled or trailing separator;
         *   · "." is a no-op segment that hides a "..";
         *   · a rooted name replaces the root, because Path.Combine DISCARDS its first
         *     argument as soon as the second one is rooted;
         *   · ":" names a drive on Windows ("C:x" is drive-relative, not a file name).
         * The method refuses everything it does not recognise. It never inspects the name
         * for a pattern, so a new escape shape cannot slip past a pattern that missed it.
         * Both separators are split on: the platform one, and "/" for a name that survived
         * extraction with a forward slash still in it. */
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
                ChatMediaStore.wipe();   // ★ photo1a PO-3 / PO-6: as the account restore above — the restored wallet starts with nothing kept (never throws; needs no wallet)
                SAvatarHeal.clear();
                applyRestorePrefs(pass);   // ★ A-13: verified above — only now the preferences change
                pushNewAccountPageDefaults();   // ★ fixb4 (#1750): the page defaults of a restored account (one push, before goHome)
                Node.loadWallet(pass);   // ★ S16 L8: the verified password (as the account restore above)
            }
            goHome();
            return true;
        }

        private void proceed(string pass)
        {
            /* ★ S16 L8 (P03, #909): VERIFY FIRST. Legacy stored the typed password before the check, so a wrong one stayed on
             * disk. The given-password overload opens the wallet; only a password that opened it is stored (below). */
            // a password change that was cut off left a whole copy beside the file: it opens with the password from before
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
                    // ★ N75: this used to push a SECOND LaunchPage and remove itself.
                    // One page holds every view now, so the lockout is a view switch —
                    // no navigation, no second WebView, and the welcome screen offers
                    // create/restore exactly as before. Both refuse while a wallet is LOADED; for a
                    // wallet file that did not open they ask first and put it aside.
                    switchView("welcome");
                }

                // Remove overlay
                Utils.sendUiCommand(this, "removeLoadingOverlay");

                return;
            }

            WalletPassChange.drop(walletPath);   // the file itself opened
            WalletPassStore.write(pass);   // ★ S16 L8: opened the wallet above; a false return is logged inside (the next cold start asks again)
            goHome();
        }

        /* ★ review MINOR-3: hand over to Home and only THEN drop this page. Since N75 this
         * page is the NavigationPage ROOT, and RemovePage on a root that is still the
         * DISPLAYED page is rejected — removePage swallows that and Disposes the page
         * anyway, which would leave a disposed LaunchPage under Home. The create path
         * always awaited its push; restore and unlock did not have to, because they ran in
         * a page that had been pushed on top of one. Now they do. */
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
