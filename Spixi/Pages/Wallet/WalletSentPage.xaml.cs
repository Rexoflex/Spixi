using IXICore;
using IXICore.Activity;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Storage;               // Preferences (hidebalance)
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
    public partial class WalletSentPage : SpixiContentPage
    {
        /* `volatile`: a pool thread sets the field (showTransaction) and the UI thread reads it (the explorer
         * verb). A render reads it ONE time, under txLock: see checkTransactionLocked. */
        private volatile Transaction transaction;
        private ActivityStatus lastActivityStatus = 0;

        private bool viewOnly = true;

        private HomePage? homePage;

        // `volatile`: every writer runs on a pool thread under txLock, and updateScreen reads it with no lock.
        // An old `true` of a confirmed transaction would stop the poll for the pending one that replaced it.
        private volatile bool isConfirmedDisplayed = false;

        // True only after a FULL burst (through setData) reached the page. Without it an exception in the
        // middle of a burst would leave the poll of updateScreen returning early for ever on an empty view.
        // It also makes the start value `= 0` of lastActivityStatus harmless: a first activity with that
        // status still gets its first burst.
        private bool burstPushed = false;
        // True when the last burst was the fallback for activity == null. It stops the same fallback burst at
        // every tick, and it stops a false "status unchanged" skip when the activity comes later
        // (lastActivityStatus is old across the gap).
        private bool lastActivityMissing = false;

        /* One lock for a render, and the UI thread never takes it. checkTransaction has callers on two threads:
         * the pool tick of Node.updateUILoop (updateScreen, while the transaction is not Final) and the UI
         * thread (onLoad, and showTransaction at each tap). The UI thread gives the work to the pool and
         * returns. So a render reads `transaction` one time and cannot mix two transactions, each burst is
         * POSTED from under the lock and reaches the page whole and in lock order, and the UI thread does not
         * wait behind a tick that waits for the storage lock of Ixian-Core. */
        private readonly object txLock = new object();
        // A swap that a LATER tap has replaced is dropped and not rendered: two pool tasks can start in
        // either order, and the last tap must be the one that shows.
        private int swapSeq = 0;
        /* What the page was last given. A swap sets `transaction` inside the lock BEFORE the burst is built
         * and posted, so for that time the card on the screen is still the one of before. The explorer verb
         * runs on the UI thread and opens what the user LOOKS at, which is this field. The burst itself
         * writes it, so a swap does not reset it. */
        private volatile Transaction? shownTransaction;
        /* How this page is presented: true when it lives in the detail pane. HomePage sets it where it
         * builds the pane. "Is the page still staging at onLoad" is NOT a safe test for that: a page slower
         * than the staging timeout is shown by the timeout, and is visible already when onLoad runs. */
        public bool paneHosted = false;

        public WalletSentPage(Transaction tx, bool view_only = true, HomePage? home = null)
        {
            viewOnly = view_only;

            InitializeComponent();
            NavigationPage.SetHasNavigationBar(this, false);
            webView.Opacity = 0;
            // The backing before the first paint is the surface colour of the page, not the old launch blue.
            Content.BackgroundColor = ThemeManager.getSurfaceColor();

            transaction = tx;

            loadPage(webView, "wallet_sent.html");

            homePage = home;
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {
            if (transaction == null)
            {
                onDismiss();
                return;
            }

            // hideBackButton FIRST: it builds the top bar of the page again, and the form of the page must be
            // final before any data comes.
            if (homePage != null)
            {
                Utils.sendUiCommand(this, "hideBackButton");
            }

            // The stored "hide balance" flag goes BEFORE the burst, so that the first render is masked already
            // (on desktop a row tap opens this page beside a masked list); the page offers an eye to reveal.
            // The log line is a diagnostic: the page offers the eye only when this push ARRIVED and its value
            // is true, and the line gives the value.
            bool hideBalancePref = Preferences.Default.Get("hidebalance", false);
            Logging.info("[WALLETDIAG] setHideBalance push · hidebalance=" + hideBalancePref);
            Utils.sendUiCommand(this, "setHideBalance", hideBalancePref.ToString());
            // Each ixian:onload is a FRESH page document (a reload of the page gives a new one): the latches
            // of the last burst are reset with it, or the burst for the new document would be skipped as
            // "unchanged" and the card would stay blank. The reset is done inside the locked pass, so that a
            // tick that ends at the same moment cannot set burstPushed again.
            checkTransaction(true);

            try
            {
                /* In the detail pane the page is revealed at once: it was painted before it was shown (the
                 * page calls bridge.painted(), and the staging waits for that), and a fade would show for
                 * 150 ms what lies under the pane, through the WebView.
                 * A PUSHED page (a narrow window, every phone) has no staging: it is on the screen when
                 * onLoad runs, and the fade covers the boot spinner of the page until the burst comes.
                 * The constructor's Opacity = 0 keeps an empty WebView off the screen until here. */
                if (paneHosted)
                {
                    webView.Opacity = 1;
                }
                else
                {
                    webView.FadeTo(1, 150);
                }
            }
            catch (Exception e)
            {
                Logging.warn("Exception: " + e);
            }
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
            else if (current_url.Equals("ixian:dismiss", StringComparison.Ordinal))
            {
                onDismiss();
            }
            else if (current_url.Equals("ixian:viewexplorer", StringComparison.Ordinal))
            {
                /* Through the one external-open gate (Utils.openExternal): it parses the link inside a
                 * guard and answers false for a bad one, so no exception leaves this handler. */
                Transaction? onScreen = shownTransaction ?? transaction;   // the transaction that the CARD shows, not the one that a swap is about to show
                if (onScreen != null)
                {
                    Utils.openExternal(String.Format("{0}?p=transaction&id={1}", Config.explorerUrl, onScreen.getTxIdString()));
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

        // Retrieve the transaction from local cache storage
        // The body never runs on the UI thread and never outside txLock (see txLock). `freshDocument` = onLoad:
        // the page document is new and empty.
        private void checkTransaction(bool freshDocument = false)
        {
            if (MainThread.IsMainThread)
            {
                Task.Run(() =>
                {
                    try
                    {
                        checkTransaction(freshDocument);
                    }
                    catch (Exception e)
                    {
                        Logging.error("Exception occurred in checkTransaction: " + e.GetType().Name);
                    }
                });
                return;
            }
            lock (txLock)
            {
                if (freshDocument)
                {
                    burstPushed = false;
                    lastActivityMissing = false;
                }
                checkTransactionLocked();
            }
        }

        private void checkTransactionLocked()
        {
            Transaction tx = transaction;   // ONE read: a swap in the middle of a pass cannot mix two transactions
            if (tx == null)
            {
                return;
            }
            Utils.sendUiCommand(this, "clearEntries");

            string confirmed = "error";

            var activity = Node.activityStorage.getActivityById(tx.id, null, true);
            Transaction? ctransaction = tx;
            if (activity != null)
            {
                // Return early only when the last burst really REACHED the page (burstPushed) and was not
                // the fallback for a missing activity (its status latch is old). The clearEntries above
                // alone only empties the staging buffer of the page; the page renders at setData.
                if (burstPushed && !lastActivityMissing && lastActivityStatus == activity.status)
                {
                    return;
                }
                // The status latch is set AFTER setData, together with burstPushed: set here, an exception
                // in the middle of a later burst would leave the new status latched and the old card on
                // the screen for ever. activity.transaction can be null: then the page's own transaction.
                ctransaction = activity.transaction ?? tx;
                if (activity.status == IXICore.Activity.ActivityStatus.Final)
                {
                    isConfirmedDisplayed = true;
                    confirmed = "true";
                }
                else if (activity.status == IXICore.Activity.ActivityStatus.Pending)
                {
                    confirmed = "false";
                }
                else if (activity.status == IXICore.Activity.ActivityStatus.Unknown)
                {
                    confirmed = "unknown";
                }
                else
                {
                    confirmed = "error";
                }
            }
            else
            {
                // The fallback burst for a missing activity is pushed ONE time. At a later tick with the
                // activity still null only the clearEntries above goes out (a buffer reset, no render).
                if (burstPushed && lastActivityMissing)
                {
                    return;
                }
                confirmed = "error";
            }

            IxiNumber amount = ctransaction.amount;

            // The time as raw epoch seconds: the page formats it for its locale. With no activity it is ""
            // (no time): the page formats only a number above 0, and would show a "0" as it is.
            string time = activity != null ? activity.timestamp.ToString() : "";

            string type = "send";

            Address addr = ctransaction.pubKey;
            if (addr.SequenceEqual(IxianHandler.getWalletStorage().getPrimaryAddress()))
            {
                // this is a sent payment

                foreach (var entry in ctransaction.toList)
                {
                    Friend? friend = FriendList.getFriend(entry.Key);
                    IxiNumber entry_amount = entry.Value.amount;
                    IxiNumber fiat_amount = entry_amount * Node.fiatPrice;

                    string username = SpixiLocalization._SL("wallet-unknown-recipient");
                    string user_avatar = "img/spixiavatar.png";
                    if (friend != null)
                    {
                        username = friend.nickname;
                        var tmp_user_avatar = IxianHandler.localStorage.getAvatarPath(friend.walletAddress.ToString());
                        if (tmp_user_avatar != null)
                        {
                            user_avatar = tmp_user_avatar;
                        }
                    }

                    Utils.sendUiCommand(this, "addEntry", entry.Key.ToString(), username, user_avatar, Utils.amountToHumanFormatString(entry_amount), Utils.amountToHumanFormatString(fiat_amount), time, type, confirmed);

                    // TODO Handle multiple recipients
                    break;
                }
            }
            else
            {
                // this is a received payment
                type = "receive";
                amount = 0;

                foreach (var entry in ctransaction.toList)
                {
                    if (IxianHandler.getWalletStorage().isMyAddress(entry.Key))
                    {
                        amount += entry.Value.amount;
                    }
                }
                IxiNumber fiat_amount = amount * Node.fiatPrice;

                Utils.sendUiCommand(this, "setReceivedMode");
                Address sender_address = ctransaction.pubKey;
                Friend friend = FriendList.getFriend(sender_address);

                string username = SpixiLocalization._SL("wallet-unknown-sender");
                string user_avatar = "img/spixiavatar.png";

                if (friend != null)
                {
                    username = friend.nickname;
                    var tmp_user_avatar = IxianHandler.localStorage.getAvatarPath(friend.walletAddress.ToString());
                    if (tmp_user_avatar != null)
                    {
                        user_avatar = tmp_user_avatar;
                    }
                }

                Utils.sendUiCommand(this, "addEntry", sender_address.ToString(), username, user_avatar, Utils.amountToHumanFormatString(amount), Utils.amountToHumanFormatString(fiat_amount), time, type, confirmed);               

            }

            IxiNumber fee = 0;
            foreach (var toEntry in ctransaction.toList.TakeLast(2))
            {
                fee += toEntry.Value.amount;
            }
            fee += ctransaction.fee;

            Utils.sendUiCommand(this, "setData", amount.ToString(), fee.ToString(),
                time, tx.getTxIdString(), confirmed);
            // Only now is the burst COMPLETE (at setData the page renders its staging buffer): arm the
            // early return for an unchanged status.
            burstPushed = true;
            shownTransaction = tx;   // the explorer verb follows the card
            lastActivityMissing = (activity == null);
            if (activity != null)
            {
                lastActivityStatus = activity.status;   // the latch is set WITH the arm
            }
            return;
        }

        /* Shows another transaction in this page, with no new page and no new WebView. The page renders only
         * from `transaction` (checkTransaction), and the page document commits a burst as one (clearEntries
         * and addEntry stage, setData commits), so the new transaction shows in one frame, with no blank.
         * EVERY field that belongs to one transaction is reset here. They are the latches that decide if the
         * poll runs: an old isConfirmedDisplayed would stop the poll of a pending transaction, and an old
         * lastActivityStatus or burstPushed would skip its first burst. A new such field is reset here too. */
        public void showTransaction(Transaction tx)
        {
            /* A tap that cannot be shown changes nothing (activity.transaction can be null): a null here
             * would become the transaction of the page, and no pass would render again. */
            if (tx == null)
            {
                return;
            }
            int seq = Interlocked.Increment(ref swapSeq);
            Task.Run(() =>
            {
                try
                {
                    lock (txLock)
                    {
                        if (seq != Volatile.Read(ref swapSeq))
                        {
                            return;   // a later tap owns the pane
                        }
                        transaction = tx;
                        lastActivityStatus = 0;
                        isConfirmedDisplayed = false;
                        burstPushed = false;
                        lastActivityMissing = false;
                        checkTransactionLocked();
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occurred in showTransaction: " + e.GetType().Name);
                }
            });
        }

        public override void updateScreen()
        {
            if (!isConfirmedDisplayed)
            {
                checkTransaction();
            }
        }

        private void onDismiss()
        {
            if (!viewOnly)
            {
                removePage(Navigation.NavigationStack[Navigation.NavigationStack.Count - 2]);
                removePage(Navigation.NavigationStack[Navigation.NavigationStack.Count - 2]);
            }
            popPageAsync();
        }

        protected override bool OnBackButtonPressed()
        {
            onDismiss();
            return true;
        }
    }
}