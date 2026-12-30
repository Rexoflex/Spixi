using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Storage;
using Plugin.Fingerprint;
using Plugin.Fingerprint.Abstractions;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI
{
    /// <summary>
    /// The ONE helper for money between a page and the app. The page only PROPOSES a payment. This class reads the proposal again, shows a NATIVE
    /// confirm made from ITS OWN reading, asks for the fingerprint or the device code when the user has turned that on, and only then signs and
    /// sends, through Node.sendTransactionFrom. Each outcome goes back to the page with a push: the page never settles a payment by itself. No key,
    /// no password and no signature crosses the bridge here (SECURITY.md).
    /// </summary>
    public static class SPayments
    {
        public const string PAYMENT_AUTH_PREF = "paymentauth";

        // One native confirm at a time in the whole app: a second request while one is open gets 'fail' and no second dialog. The latch opens by
        // itself after 120 s, so that a dialog that got lost does not stop all later payments until the app starts again.
        private static int confirmInFlight = 0;
        private static long confirmInFlightSince = 0;

        private static bool acquireConfirm()
        {
            long now = Environment.TickCount64;
            if (Interlocked.Exchange(ref confirmInFlight, 1) == 1)
            {
                if (now - Interlocked.Read(ref confirmInFlightSince) < 120000)
                {
                    return false;
                }
                Logging.warn("SPayments: stealing a stale confirm latch");
            }
            Interlocked.Exchange(ref confirmInFlightSince, now);
            return true;
        }

        private static void releaseConfirm()
        {
            Interlocked.Exchange(ref confirmInFlight, 0);
        }

        public static bool paymentAuthEnabled()
        {
            return Preferences.Default.Get(PAYMENT_AUTH_PREF, false);
        }

        /// <summary>
        /// Can the switch "Confirm payments" do something here? Not on Windows: confirmAndAuth does not use Plugin.Fingerprint there. SettingsPage
        /// asks this for the row and for its first value. A Mac answers yes; confirmAndAuth asks the device itself at each payment. The native
        /// confirm comes in every case.
        /// </summary>
        public static bool paymentAuthSupported()
        {
            return Device.RuntimePlatform != Device.WinUI;
        }

        /* A PAYMENT REQUEST TO ONE CONTACT: `ixian:sendrequest:<addr>:<amount>`. The chat page and the contact page use this one method, so the rule
         * stands one time. There is ONE recipient, and it must be the contact whose page is open. A request is a chat MESSAGE: nothing is signed and
         * no payment is sent here. Each refusal of an address or an amount shows a native alert, and the sheet of the page hears it. Only a 1:1
         * contact who accepted, in both directions (`approved` = we accepted, `state` = we are connected), can get a request. */
        public static void handleSendRequest(SpixiContentPage page, Friend friend, string payload)
        {
            // the sheet says "Requested" only after "ok"; at "fail" an alert has said why, so no second text
            Utils.sendUiCommand(page, "sendRequestResult", sendRequest(page, friend, payload) ? "ok" : "fail", "");
        }

        /** The one body for the chat, the contact page and the wallet. True = the request stands in the chat and went to Core. */
        public static bool sendRequest(SpixiContentPage page, Friend? friend, string payload)
        {
            try
            {
                int sep = payload.IndexOf(':');
                if (sep <= 0)
                {
                    return false;
                }
                string addr = payload.Substring(0, sep);
                string amountStr = payload.Substring(sep + 1);
                if (friend == null || friend.bot || friend.type != FriendType.Normal
                    || !friend.approved || friend.state != FriendState.Approved)
                {
                    // five flags, never the address: ixian.log can be shared
                    Logging.warn("sendrequest rejected: recipient (known: " + (friend != null) + ", approved: " + friend?.approved
                        + ", state: " + friend?.state + ", type: " + friend?.type + ", bot: " + friend?.bot + ")");
                    page.displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                    return false;
                }
                if (!friend.walletAddress.ToString().Equals(addr, StringComparison.Ordinal))
                {
                    Logging.warn("sendrequest rejected: address is not the open peer");
                    page.displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                    return false;
                }
                // A second dot is REJECTED (IxiNumber silently truncates "1.2.3" to 1.2 while the
                // stored message text would keep the full string).
                string[] amount_split = amountStr.Split(new string[] { "." }, StringSplitOptions.None);
                if (amount_split.Length > 2)
                {
                    page.displaySpixiAlert(SpixiLocalization._SL("wallet-error-amount-title"), SpixiLocalization._SL("wallet-error-amountdecimal-text"), SpixiLocalization._SL("global-dialog-ok"));
                    return false;
                }
                if (amount_split.Length == 1)
                {
                    amountStr = String.Format("{0}.0", amountStr);
                }
                IxiNumber _amount;
                try { _amount = new IxiNumber(amountStr); } catch (Exception) { _amount = 0; }
                if (_amount == 0 || _amount < (long)0)
                {
                    page.displaySpixiAlert(SpixiLocalization._SL("wallet-error-amount-title"), SpixiLocalization._SL("wallet-error-amount-text"), SpixiLocalization._SL("global-dialog-ok"));
                    return false;
                }
                FriendMessage? friend_message = Node.addMessageWithType(null, FriendMessageType.requestFunds, friend.walletAddress, 0, amountStr, true);
                if (friend_message == null)
                {
                    page.displaySpixiAlert(SpixiLocalization._SL("global-invalid-address-title"), SpixiLocalization._SL("global-invalid-address-text"), SpixiLocalization._SL("global-dialog-ok"));
                    return false;
                }
                CoreStreamProcessor.transactionRequest(friend_message.id, friend, _amount, null, null);
                return true;
            }
            catch (Exception ex)
            {
                Logging.error("handleSendRequest failed: " + ex.GetType().Name);
                page.displaySpixiAlert(SpixiLocalization._SL("wallet-request-error-title"), SpixiLocalization._SL("wallet-request-error-text"), SpixiLocalization._SL("global-dialog-ok"));
                return false;
            }
        }

        /* The answer to a WebView when the amount is more than the balance. ⚠ It must hold NO balance and no number that is made from it: a page must
         * not learn the balance by asking for a payment. A native alert may name the numbers: the user sees it, a script does not. */
        public static string insufficientText()
        {
            return SpixiLocalization._SL("wallet-error-balance-title");
        }

        /* The same for a tip, with the hint that the FEE counts too, and with NO number. The English text is for the languages that do not have the
         * string. */
        public static string insufficientTipText()
        {
            return SpixiLocalization._SL("wallet-error-balance-fee-text") ?? "The amount plus the network fee is more than your available balance.";
        }

        /// <summary> `ixian:feeQuery:&lt;addr&gt;:&lt;amount&gt;` → `setSendQuote(addr, amount, fee, balance, maxAmount, error)`. Amount "0" = the
        /// balance and the largest possible amount; the fee is empty then. error: '' or 'address'. Nothing is sent: the estimate signs a transaction
        /// and drops it.
        /// </summary>
        public static void handleFeeQuery(SpixiContentPage page, string payload)
        {
            try
            {
                int sep = payload.IndexOf(':');
                if (sep <= 0)
                {
                    return;
                }
                string addr = payload.Substring(0, sep);
                string amountStr = payload.Substring(sep + 1);
                string balance = "";
                try { balance = Node.getAvailableBalance().ToString(); } catch (Exception) { }
                // A question for the fee must get an answer, for a bad address too (error:'address'): the page shows "Calculating network fee…" until
                // one comes and does not ask again.
                if (!ExtendedAddress.Validate(addr))
                {
                    Utils.sendUiCommand(page, "setSendQuote", addr, amountStr, "", balance, "", "address");
                    return;
                }
                IxiNumber amount = parseAmount(amountStr);
                string fee = "";
                string maxAmount = "";
                if (amount > (long)0)
                {
                    fee = estimateFee(addr, amount);
                }
                else
                {
                    // Amount 0 = the balance and the "Max" quote: the real largest amount (two steps of the estimate), not the balance minus a
                    // guessed fee.
                    maxAmount = estimateMaxAmount(addr);
                }
                Utils.sendUiCommand(page, "setSendQuote", addr, amountStr, fee, balance, maxAmount, "");
            }
            catch (Exception ex)
            {
                Logging.error("SPayments.feeQuery failed: " + ex.Message);
            }
        }

        // The fee: the exact estimate for this amount; when that fails, the estimate at the dust limit; when that fails, "": the page then does not
        // let the user go on.
        private static string estimateFee(string addr, IxiNumber amount)
        {
            try
            {
                return Node.calculateTransactionFee(IxianHandler.primaryWalletAddress, new ExtendedAddress(addr), amount).ToString();
            }
            catch (Exception)
            {
                try
                {
                    return Node.calculateTransactionFee(IxianHandler.primaryWalletAddress, new ExtendedAddress(addr), ConsensusConfig.transactionDustLimit).ToString();
                }
                catch (Exception)
                {
                    return "";
                }
            }
        }

        // Max = available − the send-everything fee (Node's two-iteration solve).
        private static string estimateMaxAmount(string addr)
        {
            try
            {
                IxiNumber bal = Node.getAvailableBalance();
                if (bal <= (long)0)
                {
                    return "";
                }
                IxiNumber fee = Node.calculateTransactionFeeFromAvailableBalance(IxianHandler.primaryWalletAddress, new ExtendedAddress(addr));
                IxiNumber max = bal - fee;
                if (max <= (long)0)
                {
                    return "";
                }
                return max.ToString();
            }
            catch (Exception)
            {
                return "";
            }
        }

        /// <summary> `ixian:signSend:&lt;addr&gt;:&lt;amount&gt;` → native confirm (and the fingerprint) → sign and send → `signSendResult(status,
        /// info)`. status: ok | cancel | fail. `expectedRecipient` is for a page with a fixed recipient: the chat page and the contact page give
        /// their contact, and a payload with any other address is refused. The home page can send to ANY address and gives null. The native confirm
        /// shows the recipient, the amount and the fee in every case.
        /// </summary>
        public static async void handleSignSend(SpixiContentPage page, string payload, Address? expectedRecipient = null)
        {
            if (!acquireConfirm())
            {
                // a confirm is open already: the page hears it
                Utils.sendUiCommand(page, "signSendResult", "fail", "");
                return;
            }
            bool sendBegan = false;
            try
            {
                int sep = payload.IndexOf(':');
                string addr = sep > 0 ? payload.Substring(0, sep) : "";
                string amountStr = sep > 0 ? payload.Substring(sep + 1) : "";
                if (!ExtendedAddress.Validate(addr))
                {
                    Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("global-invalid-address-text"));
                    return;
                }
                if (expectedRecipient != null && !(new ExtendedAddress(addr)).PaymentAddress.SequenceEqual(expectedRecipient))
                {
                    // a page with a fixed recipient named ANOTHER one: refused, never changed
                    Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("global-invalid-address-text"));
                    return;
                }
                IxiNumber amount = parseAmount(amountStr);
                if (amount <= (long)0)
                {
                    Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("wallet-error-amount-text"));
                    return;
                }

                ExtendedAddress to = new ExtendedAddress(addr);
                bool friendSend = false;
                // The plain address of a CONTACT gets the flag OfflineTag: only then the sent payment stands in the chat, and the contact hears of it
                // (Node, for each extended address). An extended address that the user has pasted keeps its own flags. A payment to a contact is not
                // looked up on the net.
                if (to.Flag == AddressPaymentFlag.Primary && FriendList.getFriend(to.PaymentAddress) != null)
                {
                    to = new ExtendedAddress(to.PaymentAddress, AddressPaymentFlag.OfflineTag, null);
                    friendSend = true;
                }
                if (!friendSend)
                {
                    to = await CoreStreamProcessor.resolveExtendedAddress(0, to);
                    if (to == null)
                    {
                        // null when no connection can be made
                        Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("global-invalid-address-text"));
                        return;
                    }
                }

                IxiNumber fee = Node.calculateTransactionFee(IxianHandler.primaryWalletAddress, to, amount);
                IxiNumber availableBalance = Node.getAvailableBalance();
                if (amount + fee > availableBalance)
                {
                    Utils.sendUiCommand(page, "signSendResult", "fail", insufficientText());   // no balance in the text
                    return;
                }

                /* The dialog shows the address that is PAID: made from `to`, the same value that the transaction is made from. An End2End address is
                 * replaced above by resolveExtendedAddress, so `addr` of the payload can be another text. ⚠ Never show `addr` here. */
                bool ok = await confirmAndAuth(page, to.PaymentAddress.ToString(), amount, fee);
                if (!ok)
                {
                    Utils.sendUiCommand(page, "signSendResult", "cancel", "");
                    return;
                }

                Address from = IxianHandler.getWalletStorage().getPrimaryAddress();
                sendBegan = true;
                Transaction transaction = Node.sendTransactionFrom(from, to, amount, null);
                if (transaction == null)
                {
                    // no transaction was made: say so, and do not use the null
                    Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("wallet-error-amount-text"));
                    return;
                }
                Utils.sendUiCommand(page, "signSendResult", "ok", transaction.getTxIdString());
            }
            catch (Exception ex)
            {
                // The type only, never ex.Message: the Address class of Ixian-Core puts the whole address into its text.
                Logging.error("SPayments.signSend failed: " + ex.GetType().Name);
                try { Utils.sendUiCommand(page, "signSendResult", "fail", textAfterThrow(sendBegan)); } catch (Exception) { }
            }
            finally
            {
                releaseConfirm();
            }
        }

        /* The words after an exception, for a wallet send and for a paid request. Core queues a payment before the last steps of a
         * send (Node.addTransaction), so from the start of the send the payment can be out: the user is told to look in the wallet
         * first. Before that nothing was sent: "" = the page's own "could not be sent, try again". */
        private static string textAfterThrow(bool sendBegan) => sendBegan ? SpixiLocalization._SL("wallet-send-noanswer-text") : "";

        private static List<PendingTransaction> queuedPayments()
        {
            lock (PendingTransactions.pendingTransactions) return PendingTransactions.pendingTransactions.Values.ToList();
        }

        /* An incoming request that has no answer yet: ":" + the id of the payment = paid, "::" + the amount = declined, "" = deleted by the asker. */
        private static bool isOpenRequest(FriendMessage m) => m.type == FriendMessageType.requestFunds && !m.localSender && !m.message.StartsWith(":") && m.message != "";

        /* Core's rows of channel 0, with the row `id` among them. A load can leave a list that ends below an older row; then the whole
         * chat is read, in the order of SingleChatPage.loadMessages (what is not on disk first, then the read, then what came meanwhile). */
        private static List<FriendMessage>? rowsWith(Friend friend, byte[] id)
        {
            List<FriendMessage>? rows = friend.getMessages(0);
            if (rows == null || CoreMessageWriter.arrivals.openRow(rows, id, m => true) != null) return rows;
            string address = friend.walletAddress.ToString();
            CoreMessageWriter.arrivals.beforeReread(address, 0, CoreMessageWriter.instance);
            rows = friend.getMessages(0, int.MaxValue);
            if (rows != null) CoreMessageWriter.arrivals.afterReread(address, 0, rows, CoreMessageWriter.nowMs(), CoreMessageWriter.instance);
            return rows;
        }

        /* The one answer to a request: the mark in the stored row, the card, the message to the asker. `payment` null = declined.
         * A request is a message of channel 0. */
        private static void answerRequest(SingleChatPage page, Friend friend, byte[] id, Transaction? payment)
        {
            string txid = payment == null ? "" : payment.getTxIdString();
            if (!CoreMessageWriter.arrivals.change(friend.walletAddress.ToString(), 0, id, () => rowsWith(friend, id), isOpenRequest,
                m => m.message = ":" + (payment == null ? ":" + m.message : txid), CoreMessageWriter.nowMs, CoreMessageWriter.instance))
            {
                Logging.warn("SPayments: the answered request is no open row of this chat");
            }
            page.updateRequestFundsStatus(id, payment?.id, SpixiLocalization._SL(payment == null ? "chat-payment-status-declined" : "chat-payment-status-pending"));

            string msg_id = Crypto.hashToString(id);
            StreamMessage message = new StreamMessage(friend.protocolVersion);
            message.type = StreamMessageCode.info;
            message.recipient = friend.walletAddress;
            message.sender = IxianHandler.getWalletStorage().getPrimaryAddress();
            message.data = new SpixiMessage(SpixiMessageCode.requestFundsResponse, Encoding.UTF8.GetBytes(payment == null ? msg_id : msg_id + ":" + txid)).getBytes();
            CoreStreamProcessor.sendMessage(friend, message);
        }

        /// <summary>
        /// Pays a payment request of a contact IN the chat. The chat page finds the message; the card changes through the usual
        /// updateRequestFundsStatus push. `payRequestResult` answers in every case (ok, cancel, fail, gone), so that the button of the card works
        /// again.
        /// </summary>
        public static async void handlePayRequest(SingleChatPage page, Friend friend, FriendMessage? requestMsg, string msgIdHex)
        {
            if (!acquireConfirm())
            {
                Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "fail", "");
                return;
            }
            IxiNumber amount = 0;
            List<PendingTransaction>? before = null;   // Core's queue at the start of the send
            try
            {
                // A request that cannot be paid is "gone". "cancel" = the native confirm or the fingerprint step did not end with a yes: the page
                // then lets the button be pressed again and says nothing.
                if (requestMsg == null || !isOpenRequest(requestMsg))
                {
                    // unknown / own / already paid or declined — nothing to pay
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "gone", "");
                    return;
                }
                amount = parseAmount(requestMsg.message);
                if (amount <= (long)0)
                {
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "gone", "");
                    return;
                }

                ExtendedAddress to = new ExtendedAddress(friend.walletAddress, AddressPaymentFlag.OfflineTag, null);
                IxiNumber fee = Node.calculateTransactionFee(IxianHandler.primaryWalletAddress, to, amount);
                IxiNumber availableBalance = Node.getAvailableBalance();
                if (amount + fee > availableBalance)
                {
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "fail", insufficientText());   // no balance in the text
                    return;
                }

                // The address that is paid, from the same `to` as the transaction below; confirmAndAuth adds the name of the contact.
                bool ok = await confirmAndAuth(page, to.PaymentAddress.ToString(), amount, fee);
                if (!ok)
                {
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "cancel", "");
                    return;
                }
                // The row that Core holds now: a load can have replaced the list while the dialog was open.
                if (CoreMessageWriter.arrivals.openRow(rowsWith(friend, requestMsg.id), requestMsg.id, isOpenRequest) == null)
                {
                    // it was settled while the confirm was open (paid or declined on another way, or deleted): "gone"
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "gone", "");
                    return;
                }

                Address from = IxianHandler.getWalletStorage().getPrimaryAddress();
                before = queuedPayments();
                Transaction transaction = Node.sendTransactionFrom(from, to, amount, null);
                if (transaction == null)
                {
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "fail", SpixiLocalization._SL("wallet-error-amount-text"));
                    return;
                }
                answerRequest(page, friend, requestMsg.id, transaction);
                Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "ok", "");
            }
            catch (Exception ex)
            {
                Logging.error("SPayments.payRequest failed: " + ex.GetType().Name);   // the type only: the text of the exception can hold the address
                try
                {
                    /* A send that broke after Core had queued the payment: the payment is known and goes out, so the request takes it
                     * as its answer. No new payment to this contact in the queue: nothing was sent, and the request stays open. */
                    Transaction? queued = before == null ? null : queuedPayments().Except(before).Select(p => p.transaction)
                        .FirstOrDefault(tx => tx.toList.TryGetValue(friend.walletAddress, out var entry) && entry.amount == amount);
                    if (queued != null)
                    {
                        answerRequest(page, friend, requestMsg!.id, queued);
                    }
                }
                catch (Exception e)
                {
                    Logging.error("SPayments.payRequest: the request was not marked: " + e.GetType().Name);
                }
                try { Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "fail", textAfterThrow(before != null)); } catch (Exception) { }
            }
            finally
            {
                releaseConfirm();
            }
        }

        /// <summary>
        /// DECLINE, on the card in the chat. It sends a MESSAGE and spends nothing: a `requestFundsResponse` with the id of the request and NO
        /// transaction id tells the asker "no". Our own copy gets `::` in front, the mark for "settled" that every reader knows, and the card changes
        /// through the usual updateRequestFundsStatus push.
        /// A request that has an answer already (its message starts with ':') is not touched: a second tap sends no second answer and does not write
        /// over a transaction id.
        /// </summary>
        public static void declineRequest(SingleChatPage page, Friend friend, FriendMessage? requestMsg, string msgIdHex)
        {
            try
            {
                if (friend == null || requestMsg == null || !isOpenRequest(requestMsg))
                {
                    // already paid, already declined, ours, or gone — the card re-renders
                    // from the push and its latch releases
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "gone", "");
                    return;
                }

                answerRequest(page, friend, requestMsg.id, null);
                Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "ok", "");
            }
            catch (Exception ex)
            {
                Logging.error("SPayments.declineRequest failed: " + ex.Message);
                try { Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "fail", ""); } catch (Exception) { }
            }
        }

        /// <summary>
        /// The native confirm for a TIP. A tip is a payment: the page gives the amount, and the app signs and sends it. So it has the same dialog
        /// BEFORE it is sent, with the same numbers, the same fingerprint step and the same latch as Send and Pay. ⚠ Do not take it out: the page has
        /// no other review step for a tip. Returns false when the user cancels, when another confirm is open, or when the dialog cannot be shown: the
        /// caller then sends nothing.
        /// </summary>
        public static async Task<bool> confirmTip(SpixiContentPage page, string addr, IxiNumber amount, IxiNumber fee)
        {
            if (!acquireConfirm())
            {
                return false;
            }
            try
            {
                return await confirmAndAuth(page, addr, amount, fee);   // confirmAndAuth makes the lines for the recipient
            }
            finally
            {
                releaseConfirm();
            }
        }

        /// <summary>
        /// The NATIVE confirm, then the fingerprint step. The dialog shows the recipient, the amount and the fee from the app's OWN reading, never a
        /// text of the page. It takes the ADDRESS that is signed and makes the lines for the recipient itself, so no caller can leave the address
        /// out. recipientDisplay puts the name of the contact above it, cleaned and shortened by displayName.
        /// </summary>
        private static async Task<bool> confirmAndAuth(SpixiContentPage page, string address, IxiNumber amount, IxiNumber fee)
        {
            string title = SpixiLocalization._SL("wallet-send2-confirm-title");   // "You are about to send"
            string body = Utils.amountToLocalizedDisplayString(amount) + " IXI\n→ " + recipientDisplay(address) + "\n\n"
                + SpixiLocalization._SL("wallet-send2-info") + " "
                + Utils.amountToLocalizedDisplayString(fee) + " "
                + SpixiLocalization._SL("wallet-send2-feeinfo");
            // Through displaySpixiAlert: a page that is shown as an overlay (every chat) is NOT in the navigation tree, and a DisplayAlert on such a
            // page never appears.
            bool ok = false;
            try
            {
#if WINDOWS
                /* On Windows, Enter alone must not send. With both switches on (PayConfirmSafeDefault and NativeConfirm, see
                 * FixB2Rules.useSafeDialog), SConfirm's dialog has the same title, text and buttons, and Cancel is the default button; ONLY the send
                 * button is a yes: Esc, a closed dialog, a second dialog and each error are Cancel. Else the usual dialog. Nothing else depends on
                 * it: not what is signed, not the fingerprint step below, not the order confirm → fingerprint → send. */
                var alertTask = FixB2Rules.useSafeDialog(SpixiFlags.PayConfirmSafeDefault, SpixiFlags.NativeConfirm)
                    ? SConfirm.askPlainSafeWinAsync(title, body,
                    SpixiLocalization._SL("wallet-send2-confirm"),
                    SpixiLocalization._SL("global-dialog-cancel"))
                    : page.displaySpixiAlert(title, body,
                    SpixiLocalization._SL("wallet-send2-confirm"),
                    SpixiLocalization._SL("global-dialog-cancel"));
#else
                var alertTask = page.displaySpixiAlert(title, body,
                    SpixiLocalization._SL("wallet-send2-confirm"),
                    SpixiLocalization._SL("global-dialog-cancel"));
#endif
                ok = alertTask != null && await alertTask;
            }
            catch (Exception ex)
            {
                Logging.error("SPayments confirm failed: " + ex.Message);
                ok = false;
            }
            if (!ok)
            {
                return false;
            }
            if (!paymentAuthEnabled())
            {
                return true;
            }
            if (Device.RuntimePlatform == Device.WinUI)
            {
                return true;   // Plugin.Fingerprint is not used on Windows, as for the app lock
            }
            try
            {
                bool available = await CrossFingerprint.Current.IsAvailableAsync(true);
                if (!available)
                {
                    return true;   // the device has no such check now: the native confirm stands
                }
                var dialogConfig = new AuthenticationRequestConfiguration("SPIXI", title)
                {
                    AllowAlternativeAuthentication = true,
                    ConfirmationRequired = true
                };
                var result = await CrossFingerprint.Current.AuthenticateAsync(dialogConfig);
                return result.Authenticated;
            }
            catch (Exception ex)
            {
                Logging.error("SPayments auth failed: " + ex.Message);
                return false;   // the setting is ON and auth errored → fail CLOSED
            }
        }

        private static IxiNumber parseAmount(string s)
        {
            try
            {
                return new IxiNumber(s);
            }
            catch (Exception)
            {
                return new IxiNumber(0);
            }
        }

        // The name and the FULL address for a contact, else the address alone. The address is ALWAYS there: that is what the confirm is for. The name
        // comes from the contact and goes through displayName.
        private static string recipientDisplay(string addr)
        {
            try
            {
                Friend? f = FriendList.getFriend(new Address(addr));
                if (f != null)
                {
                    // the ONE value in this dialog that a contact chooses: cut to one line
                    string nick = displayName(MemberNameRule.shown(f.nickname));   // an address is no name: the line under it is the address
                    if (nick.Length > 0)
                    {
                        return nick + "\n" + addr;
                    }
                }
            }
            catch (Exception) { }
            return addr;
        }

        /* CLEANS THE NAME OF A CONTACT FOR THE PAYMENT DIALOG. The contact chooses `Friend.nickname`, and Core stores it as it comes. Here it becomes
         * ONE short line:
         *   · only characters of the Unicode categories in isDisplaySafe stay, so a line break, a control character or a change of the writing
         *   direction goes;
         *   · several spaces become one;
         *   · at most NICKNAME_DISPLAY_MAX characters, which is shorter than any address (about 45 characters).
         * So the name stays above the address and cannot look like one. For the DISPLAY only: the amount, the fee and the recipient come from
         * elsewhere. */
        private const int NICKNAME_DISPLAY_MAX = 32;

        private static string displayName(string nick)
        {
            if (String.IsNullOrEmpty(nick))
            {
                return "";
            }
            StringBuilder sb = new StringBuilder(nick.Length);
            bool pendingSpace = false;
            foreach (char c in nick)
            {
                if (!isDisplaySafe(c))
                {
                    // whitespace and every refused character become ONE separator, so
                    // removing a character cannot join two words together
                    pendingSpace = true;
                    continue;
                }
                if (pendingSpace && sb.Length > 0)
                {
                    sb.Append(' ');
                }
                pendingSpace = false;
                sb.Append(c);
            }
            string display = sb.ToString();
            if (display.Length > NICKNAME_DISPLAY_MAX)
            {
                int cut = NICKNAME_DISPLAY_MAX;
                if (char.IsHighSurrogate(display[cut - 1]))
                {
                    cut = cut - 1;   // never cut a surrogate pair in half
                }
                display = display.Substring(0, cut) + "…";
            }
            return display;
        }

        // The characters that stay: those of the Unicode categories that are named here. All others go (control, format, line and paragraph
        // separators, private use, not assigned). Marks stay: they carry accents and the vowel signs of Indic scripts. A space is not in the list on
        // purpose: displayName makes the one separator from it. Surrogates stay, so that emoji live.
        private static bool isDisplaySafe(char c)
        {
            switch (char.GetUnicodeCategory(c))
            {
                case UnicodeCategory.UppercaseLetter:
                case UnicodeCategory.LowercaseLetter:
                case UnicodeCategory.TitlecaseLetter:
                case UnicodeCategory.ModifierLetter:
                case UnicodeCategory.OtherLetter:
                case UnicodeCategory.NonSpacingMark:
                case UnicodeCategory.SpacingCombiningMark:
                case UnicodeCategory.EnclosingMark:
                case UnicodeCategory.DecimalDigitNumber:
                case UnicodeCategory.LetterNumber:
                case UnicodeCategory.OtherNumber:
                case UnicodeCategory.ConnectorPunctuation:
                case UnicodeCategory.DashPunctuation:
                case UnicodeCategory.OpenPunctuation:
                case UnicodeCategory.ClosePunctuation:
                case UnicodeCategory.InitialQuotePunctuation:
                case UnicodeCategory.FinalQuotePunctuation:
                case UnicodeCategory.OtherPunctuation:
                case UnicodeCategory.MathSymbol:
                case UnicodeCategory.CurrencySymbol:
                case UnicodeCategory.ModifierSymbol:
                case UnicodeCategory.OtherSymbol:
                case UnicodeCategory.Surrogate:
                    return true;
                default:
                    return false;
            }
        }
    }
}
