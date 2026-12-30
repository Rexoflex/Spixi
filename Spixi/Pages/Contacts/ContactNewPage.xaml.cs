using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Controls.Xaml;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Linq;
using System.Web;

namespace SPIXI
{
    [XamlCompilation(XamlCompilationOptions.Compile)]
	public partial class ContactNewPage : SpixiContentPage
	{
        private string wallet_to_add = "";

        public event EventHandler<SPIXI.EventArgs<string>>? pickSucceeded = null;

        public ContactNewPage ()
		{
			InitializeComponent ();
            NavigationPage.SetHasNavigationBar(this, false);

            loadPage(webView, "contact_new.html");
        }

        public ContactNewPage(string wal_id)
        {
            InitializeComponent();
            NavigationPage.SetHasNavigationBar(this, false);

            wallet_to_add = wal_id;

            loadPage(webView, "contact_new.html");
        }

        private void onNavigated(object sender, WebNavigatedEventArgs e)
        {
            // Deprecated due to WPF, use onLoad
        }

        private void onLoad()
        {
            if (wallet_to_add != null && wallet_to_add.Length > 0)
            {
                Utils.sendUiCommand(this, "setAddress", wallet_to_add);
            }
#if MACCATALYST
            /* A diagnostic for "paste does nothing in this field" on the Mac: one bool, no content. Does the
             * system pasteboard hold TEXT when this page opens? False after a copy = the copy did not reach
             * the pasteboard. `HasStrings` only detects: it reads no data and shows no paste prompt. */
            try { Logging.info("[M5] add-contact pasteboard hasStrings=" + UIKit.UIPasteboard.General.HasStrings); }
            catch (Exception ex) { Logging.warn("[M5] pasteboard probe failed: " + ex.GetType().Name); }
#endif
        }

        private void onNavigating(object sender, WebNavigatingEventArgs e)
        {
            string current_url = HttpUtility.UrlDecode(e.Url);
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
            else if (current_url.Contains("ixian:request:"))
            {
                try
                {
                    string[] split = current_url.Split(new string[] { "ixian:request:" }, StringSplitOptions.None);
                    onRequest(split[1]);
                }catch(Exception)
                {
                    displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                }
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
            else if (current_url.StartsWith("ixian:checkAddress:", StringComparison.Ordinal))
            {
                /* The work is in answerCheckAddress, so that the home page, which shows the same screen,
                 * asks the same question. An address that is a contact already is told BEFORE the request,
                 * as a line with a "View contact" button: it is not a failure. */
                answerCheckAddress(this, current_url.Substring("ixian:checkAddress:".Length));
            }
            else if (current_url.StartsWith("ixian:viewcontact:", StringComparison.Ordinal))
            {
                // "View contact": this form is replaced by the page of the contact (the same slot, the
                // same tag). Nothing is sent and nothing is added.
                string address = current_url.Substring("ixian:viewcontact:".Length);
                try
                {
                    Friend? known = FriendList.getFriend(new Address(address));
                    if (known != null)
                    {
                        // tag and column stay at their defaults ON PURPOSE: with `replaces` set,
                        // pushPageLoaded takes the slot of the replaced overlay, so on a wide window the
                        // contact page comes in the SAME detail column as the form, not over the whole window.
                        pushPageLoaded(new ContactDetails(known, false, null, false), 4000, null, -1, this);
                    }
                }
                catch (Exception ex)
                {
                    Logging.error("viewcontact failed: " + ex.GetType().Name);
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

        private void HandleScanSucceeded(object? sender, SPIXI.EventArgs<string> e)
        {
            string wallets_to_add = e.Value;

            processQRResult(wallets_to_add);
        }

        public async void quickScan()
        {
            var scanPage = new ScanPage();
            scanPage.scanSucceeded += HandleScanSucceeded;
            await hostNav.PushAsync(scanPage, Config.defaultXamarinAnimations);   // on the root navigation
        }

        /* The address part of the scanned text, by Utils.scanAddressOf (each form of the grammar: addr · addr:ixi ·
         * addr:send:<amount>). The length test is the only thing here that refuses other text. */
        public void processQRResult(string result)
        {
            string wal = Utils.scanAddressOf(result);
            // TODO: enter exact Ixian address length
            if (wal.Length > 20 && wal.Length < 128)
            {
                Utils.sendUiCommand(this, "setAddress", wal);
            }
        }

        /* The one place that sends a contact request. Two hosts run it: this page, and the home page, which shows
         * the same screen in its own WebView. It RETURNS AN OUTCOME and does not alert, pop or push: this page
         * answers a refusal with a native alert and a pop, and the home page has no page to pop, so it needs the
         * result as data. The presentation stays with each host. */
        public enum AddContactOutcome { Sent, InvalidAddress, SelfAddress, AlreadyContact, RemoveRefused, RemoveFailed }

        /* `addAgain` (SAddAgain, after a native yes): the stored entry the user confirmed. It is removed by the app's own Remove of
         * a contact (SContacts.removeContact: the history, the photo, the kept media, the favourite, the sighting, the per-contact
         * stores; never a group leave), then added again by the tail below. A participant of a stored group is refused BEFORE
         * anything is removed (RemoveRefused); a remove that does not answer "ok" → RemoveFailed, no add. Another entry under the
         * address → AlreadyContact, nothing changed. Only this call can get the two Remove outcomes. */
        public static AddContactOutcome addContactCore(string recipient_address_string, out string? contactName, Friend? addAgain = null)
        {
            contactName = null;
            ExtendedAddress ext_recipient_address;
            try
            {
                ext_recipient_address = new ExtendedAddress(recipient_address_string);
            }
            catch (Exception ex)
            {
                Logging.error("Invalid address format: " + ex.GetType().Name);   // the type, NOT ex.Message:
                // the exception text of Ixian-Core's Address constructor holds the whole address, and ixian.log
                // can be shared.
                return AddContactOutcome.InvalidAddress;
            }

            Address recipient_address = ext_recipient_address.RoutingAddress;
            if (recipient_address.SequenceEqual(IxianHandler.getWalletStorage().getPrimaryAddress()))
            {
                return AddContactOutcome.SelfAddress;
            }

            Friend? old_friend = FriendList.getFriend(recipient_address);
            if (old_friend != null)
            {
                if (old_friend.pendingDeletion)
                {
                    FriendList.removeFriend(old_friend);
                    SReactionFlags.clear(old_friend.walletAddress?.ToString());    // the contact that is added again starts without the old heart
                    SAppDeclines.clear(old_friend.walletAddress?.ToString());   // and without its declined app invites
                    SentSweepOnForget.forget(old_friend.walletAddress?.ToString());   // the joined rows, the played clips and the photo groups leave with it too
                    CoreMessageWriter.arrivals.forgetAddress(old_friend.walletAddress.ToString());   // and with no kept arrival
                    SNotificationPrefs.forgetContact(old_friend.walletAddress?.ToString());   // and not muted
                    UIHelpers.shouldRefreshContacts = true;
                }
                else if (addAgain != null && ReferenceEquals(old_friend, addAgain))
                {
                    if (old_friend.bot || old_friend.type != FriendType.Normal)
                    {
                        return AddContactOutcome.AlreadyContact;   // never the leave path of a bot or a group
                    }
                    if (SContacts.sharedGroups(old_friend).Count > 0)
                    {
                        return AddContactOutcome.RemoveRefused;
                    }
                    string removed = SContacts.removeContact(old_friend, false, out _);
                    if (removed != "ok")
                    {
                        return removed == "blocked" ? AddContactOutcome.RemoveRefused : AddContactOutcome.RemoveFailed;
                    }
                }
                else
                {
                    return AddContactOutcome.AlreadyContact;
                }
            }

            contactName = recipient_address.ToString();
            Friend? friend = FriendList.addFriend(FriendType.Normal, FriendState.RequestSent, recipient_address, null, contactName, null, null, 0);

            if (friend != null)
            {
                friend.save();
                SRequestIgnore.remove(recipient_address.ToString());   // the user's own request is their latest word: take the address off the ignore list BEFORE the send (a send that throws must not leave it listed)

                StreamProcessor.sendContactRequest(friend);

                HomePage.writeRequestSentMarker(recipient_address);   // the "request sent" marker of the chat; it must not count as unread

                UIHelpers.shouldRefreshContacts = true;
            }

            return friend == null && addAgain != null ? AddContactOutcome.RemoveFailed : AddContactOutcome.Sent;   // add again: no request went out
        }

        /* The same tests that the request itself makes, as a QUESTION (ixian:checkAddress:). This page and the
         * home page both ask here, so they cannot disagree about what a request would do. */
        public static void answerCheckAddress(SpixiContentPage page, string address)
        {
            SAddAgain.forgetOffer(page);   // every answer replaces the page's last offer of "Add again"
            try
            {
                ExtendedAddress ext = new ExtendedAddress(address);
                Address routing = ext.RoutingAddress;
                if (routing.SequenceEqual(IxianHandler.getWalletStorage().getPrimaryAddress()))
                {
                    Utils.sendUiCommand(page, "onKnownAddress", "self", "", "", address);
                    return;
                }
                Friend? known = FriendList.getFriend(routing);
                // pendingDeletion is NOT a duplicate — the request removes and re-adds it.
                if (known != null && !known.pendingDeletion)
                {
                    // The 4th arg is the string we were ASKED about, echoed back: the shell
                    // correlates the async answer with the field's current value, and the
                    // ROUTING address can differ from what was typed.
                    string offer = SAddAgain.offerWord(page, known, routing.ToString());   // "addagain" = the card shows "Add again": a 6th argument
                    if (Fixb6Flags.KnownContactPhoto && page is ContactNewPage)
                    {
                        // This page holds no roster: a 5th argument carries the contact row's photo, from the row's
                        // source (getAvatarPath of the stored friend → imageToDataUri and its bounded cache); "" = initials.
                        string photo = Utils.imageToDataUri(IxianHandler.localStorage.getAvatarPath(known.walletAddress.ToString()) ?? "");
                        string photoArg = photo != null && photo.StartsWith("data:image/", StringComparison.Ordinal) ? photo : "";
                        if (offer.Length > 0)
                        {
                            Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, photoArg, offer);
                            return;
                        }
                        Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname,
                            address, photoArg);
                        return;
                    }
                    if (offer.Length > 0)
                    {
                        Utils.sendUiCommand(page, "onKnownAddress", "contact", routing.ToString(), known.nickname == null ? "" : known.nickname, address, "", offer);
                        return;
                    }
                    Utils.sendUiCommand(page, "onKnownAddress", "contact",
                        routing.ToString(), known.nickname == null ? "" : known.nickname, address);
                    return;
                }
                // The string that we were ASKED about, sent back (as onKnownAddress does), so that a slow
                // answer for A cannot show ✓ on B.
                Utils.sendUiCommand(page, "onValidAddress", address);
            }
            catch (Exception ex)
            {
                Logging.error("Invalid address format: " + ex.GetType().Name);   // the type, NOT ex.Message:
                // the exception text of Ixian-Core's Address constructor holds the whole address, and ixian.log
                // can be shared.
            }
        }

        public void onRequest(string recipient_address_string)
        {
            string? contactName = null;
            AddContactOutcome outcome;
            try
            {
                outcome = addContactCore(recipient_address_string, out contactName);
            }
            catch (Exception)
            {
                // This page swallows a failure that is not expected and goes on to the pick or the pop
                // below, as for a sent request.
                outcome = AddContactOutcome.Sent;
            }

            /* Each refusal ANSWERS the page with onRequestResult("0", msg), so that its Send button is free
             * again at the result. The native alert stays: it is this page's own way to tell the user. */
            if (outcome == AddContactOutcome.InvalidAddress)
            {
                Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("global-invalid-address-text"));
                displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                return;
            }
            if (outcome == AddContactOutcome.SelfAddress)
            {
                Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("contact-new-invalid-address-self-text"));
                displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("contact-new-invalid-address-self-text"), SpixiLocalization._SL("global-dialog-ok"));
                return;
            }
            if (outcome == AddContactOutcome.AlreadyContact)
            {
                if (SAddAgain.tryStart(this, recipient_address_string, outcome))
                {
                    return;
                }
                Utils.sendUiCommand(this, "onRequestResult", "0", SpixiLocalization._SL("contact-new-invalid-address-exists-text"));
                displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("contact-new-invalid-address-exists-text"), SpixiLocalization._SL("global-dialog-ok"));
                return;
            }

            finishSent(contactName);
        }

        /** The page's answer to a sent request (also SAddAgain's, after an "Add again"): the pick, else the pop and the Chats list. */
        public void finishSent(string? contactName)
        {
            if (pickSucceeded != null)
            {
                pickSucceeded(this, new SPIXI.EventArgs<string>(contactName));
            }
            else
            {
                popPageAsync();
                HomePage.InstanceOrNull()?.landOnTab("chats");   // the new row "Request sent" stands there; the shell closes its Contacts panel first
            }
        }

        protected override bool OnBackButtonPressed()
        {
            popPageAsync();
            return true;
        }
    }
}