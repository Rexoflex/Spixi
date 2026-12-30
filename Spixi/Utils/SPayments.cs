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
    /// W5/W6 (#523/#524/#525) — the ONE money hand-off helper for the redesigned shells.
    /// The WebView only PROPOSES a payment. This class re-parses the proposal, shows a
    /// NATIVE confirm built from ITS OWN parse, runs the optional payment auth (PA1),
    /// and only then signs and broadcasts through the SAME sanctioned path the legacy
    /// pages use (Node.sendTransactionFrom). Every outcome is answered with a push —
    /// the shell never resolves a money action on its own.
    /// SECURITY.md: no key, no password and no signature crosses the bridge here.
    /// </summary>
    public static class SPayments
    {
        public const string PAYMENT_AUTH_PREF = "paymentauth";

        // One native confirm at a time, app-wide. A second signSend/payRequest while
        // one confirm is open answers 'fail' (with the default copy) instead of
        // stacking dialogs. ★ Loop fix: the latch SELF-HEALS after 120 s — a lost
        // alert must never wedge every later money action until an app restart.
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
        /// ★ W-g (Batch W, loop r1 B-1/C-1): where the "Confirm payments" gate can ACT.
        /// confirmAndAuth skips Plugin.Fingerprint on WinUI (the LockPage:382 rule), so
        /// there the toggle is a no-op switch — SettingsPage withholds the cap + the seed.
        /// ONE predicate for both sites. MacCatalyst is NOT gated here: whether Touch ID
        /// answers IsAvailableAsync there is a device fact for the Mac session, not a
        /// source fact. The runtime residual (a device with nothing enrolled →
        /// IsAvailableAsync false → the explicit native confirm stands) is documented,
        /// not gated: it is async device state, and the native confirm is still the wall.
        /// </summary>
        public static bool paymentAuthSupported()
        {
            return Device.RuntimePlatform != Device.WinUI;
        }

        /// <summary>
        /// W6 — `ixian:feeQuery:&lt;addr&gt;:&lt;amount&gt;` →
        /// `setSendQuote(addr, amount, fee, balance, maxAmount, error)`.
        /// Amount "0" = balance + Max quote (fee slot empty → the review stays gated).
        /// error: '' | 'address'. Nothing is broadcast; the estimation signs a
        /// DISCARDED tx — the same mechanism the legacy pages use.
        /// </summary>
        /* ★★ L1 (#640) — THE PEER-SCOPED PAYMENT REQUEST, IN ONE PLACE.
         *
         * This method was `SingleChatPage.onSendRequestFromChat` and is UNCHANGED
         * except that it now takes its page and its friend as arguments. It moved
         * because contact details grew the same Request action when the legacy
         * WalletReceivePage was deleted, and a second copy of a money guard is the
         * V-8 pattern: two homes for one rule, and they drift.
         *
         * The W8 grammar: `ixian:sendrequest:<addr>:<amount>`, ONE recipient, and the
         * address MUST be the peer whose surface is open. A request is a chat MESSAGE
         * — nothing is signed and nothing is broadcast here (SECURITY.md).
         *
         * ★ Every rejection is SURFACED (#268 FIX-3) by a native alert, and the sheet hears it. The
         * recipient list of a page is no boundary: only a 1:1 person who accepted, in both directions
         * (`approved` = I accepted, `state` = we are connected), gets a request. FAIL CLOSED on the type.
         */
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

        /* ★ S14 (#1286): the over-balance answer pushed to a WebView. It must carry NO
         * balance and no number derived from it: `ixian:signSend:<peer>:<huge>` (or a tip)
         * would otherwise read the exact balance with one call, before any native confirm.
         * The existing title key ("Insufficient Balance") — no new string. Native alerts
         * (displaySpixiAlert) may still name both numbers: the user sees those, a script does not. */
        public static string insufficientText()
        {
            return SpixiLocalization._SL("wallet-error-balance-title");
        }

        /* ★ S15 (#1294 (b), Damir 2026-10-10): the TIP's over-balance line. S14 dropped the r4 sentence (it carried the
         * balance) and with it the hint that the FEE counts too; this restores the hint with NO number. One new string
         * (en-us; the #564 `??` fallback for the languages that do not carry it yet). */
        public static string insufficientTipText()
        {
            return SpixiLocalization._SL("wallet-error-balance-fee-text") ?? "The amount plus the network fee is more than your available balance.";
        }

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
                // ★ Loop MAJOR fix: a quote is ALWAYS answered. A silent drop stranded
                // the compose on "Calculating network fee…" forever (the shell dedupes
                // the ask). An invalid address answers with error:'address'.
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
                    // amount 0 = the balance + Max quote: the Max button needs a REAL
                    // ceiling (the two-iteration solve), not balance − a guessed fee.
                    maxAmount = estimateMaxAmount(addr);
                }
                Utils.sendUiCommand(page, "setSendQuote", addr, amountStr, fee, balance, maxAmount, "");
            }
            catch (Exception ex)
            {
                Logging.error("SPayments.feeQuery failed: " + ex.Message);
            }
        }

        // Fee ladder (W6): the exact per-amount estimate; on failure the dust-limit
        // estimate; on failure "" — the shell keeps the review GATED (no invented fee).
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

        /// <summary>
        /// W5 — `ixian:signSend:&lt;addr&gt;:&lt;amount&gt;` → native confirm (+ auth) → sign +
        /// broadcast → `signSendResult(status, info)`. status: ok | cancel | fail.
        /// </summary>
        /* ★ Session H review (auditor B MINOR-4 / gate sweep): `expectedRecipient` scopes a
         * PEER-LOCKED surface. contact_details.html and chat.html both compose with
         * lockedRecipient (the peer is fixed in the UI), so their C# handlers pass the
         * page's peer and any other address in the payload is refused before parsing —
         * the same shape handleSendRequest has carried since L1. HomePage (quickscan /
         * wallet Send) legitimately composes to ANY address and passes null. The native
         * confirm (recipient shown, amount, fee) still stands behind every path; this is
         * defence in depth against a compromised chat WebView proposing a swap. */
        public static async void handleSignSend(SpixiContentPage page, string payload, Address? expectedRecipient = null)
        {
            if (!acquireConfirm())
            {
                // a confirm is already open — say so, never silently (loop fix)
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
                    // a peer-locked surface proposed a DIFFERENT recipient — refuse, never reinterpret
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
                // ★ Loop MAJOR fix: a bare base58 address to a CONTACT rides OfflineTag —
                // the flag every legacy chat-originated send carries, and the ONLY thing
                // that produces the sent-funds chat bubble + the P2P notify
                // (Node.cs:751-763 fires per extended address). A user-pasted extended
                // form keeps its own flags; friend sends skip the network resolve
                // (legacy parity: SingleChatPage:480 never resolved).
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
                        // resolve can answer null on connect failure (loop MINOR fix)
                        Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("global-invalid-address-text"));
                        return;
                    }
                }

                IxiNumber fee = Node.calculateTransactionFee(IxianHandler.primaryWalletAddress, to, amount);
                IxiNumber availableBalance = Node.getAvailableBalance();
                if (amount + fee > availableBalance)
                {
                    Utils.sendUiCommand(page, "signSendResult", "fail", insufficientText());   // ★ S14 (#1286): no balance in the text
                    return;
                }

                /* ★ HANDOVER SWEEP I-3 — THE CONFIRM NAMES THE ADDRESS THAT IS PAID.
                 * The dialog used to be built from `addr`, the payload slice, while an
                 * End2End address is REPLACED above by resolveExtendedAddress with a
                 * payment address that comes off the network. The two strings differ on
                 * exactly that path, and the transaction is built from `to`
                 * (Node.prepareTransactionFrom puts to.PaymentAddress in the toList), so
                 * the user could approve one address and pay another.
                 * The display is now derived from the SAME value that is signed. For a
                 * bare base58 address the string is unchanged. */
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
                    // the legacy send page's own guard class (WalletSend2Page, deleted with
                    // ★★ L1 #640) — never dereference a failed send
                    Utils.sendUiCommand(page, "signSendResult", "fail", SpixiLocalization._SL("wallet-error-amount-text"));
                    return;
                }
                Utils.sendUiCommand(page, "signSendResult", "ok", transaction.getTxIdString());
            }
            catch (Exception ex)
            {
                // ★ Sweep G-3: no ex.Message. This try builds an ExtendedAddress from the
                // payload, and Ixian-Core's Address ctor formats the whole base58 into its
                // exception text (Address.cs, "Invalid address was specified …").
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
        /// W5 — pay an incoming payment request IN PLACE: the WalletContactRequestPage
        /// onSend body, extracted, plus the null guard that page lacks. The caller
        /// (SingleChatPage) resolves the FriendMessage; the card flips through the
        /// normal updateRequestFundsStatus push. `payRequestResult` answers cancel/fail
        /// so the card's Pay latch can release.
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
                // ★ Batch W loop r1 A-1: an UNPAYABLE request is "gone", never "cancel".
                // "cancel" is reserved for the user backing out of the native confirm —
                // the shell renders it as a SILENT re-enable, which for these five cases
                // was a permanent silent no-op on Confirm & send.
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
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "fail", insufficientText());   // ★ S14 (#1286): no balance in the text
                    return;
                }

                // ★ Sweep A-9 / I-2: this path used to pass the bare nickname, so the
                // one dialog that guards signing named a peer-chosen string and showed no
                // address at all. It passes the address that is paid — the same `to` the
                // transaction below is built from — and confirmAndAuth adds the nickname.
                bool ok = await confirmAndAuth(page, to.PaymentAddress.ToString(), amount, fee);
                if (!ok)
                {
                    Utils.sendUiCommand(page, "payRequestResult", msgIdHex, "cancel", "");
                    return;
                }
                // The row that Core holds now: a load can have replaced the list while the dialog was open.
                if (CoreMessageWriter.arrivals.openRow(rowsWith(friend, requestMsg.id), requestMsg.id, isOpenRequest) == null)
                {
                    // settled while the confirm was open (remote decline echo / double path) — "gone" (loop r1 A-1)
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
                Logging.error("SPayments.payRequest failed: " + ex.GetType().Name);   // sweep G-3: no ex.Message — an address ctor error carries the token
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
        /// ★★ DECLINE, on the CARD (Damir's decision 3, 2026-08-29: "Decline lives on the
        /// card only, and the outcome shows on both sides").
        ///
        /// This body is `WalletContactRequestPage.onDecline`, extracted verbatim plus the
        /// null and state guards that page lacked, so the native page can go. It SENDS A
        /// MESSAGE and spends nothing: a `requestFundsResponse` carrying the request's id
        /// and NO txid is what tells the asker "no". The local copy is prefixed `::`,
        /// which is the settled marker every reader already understands, and the card
        /// flips through the ordinary `updateRequestFundsStatus` push.
        ///
        /// Idempotent by construction: a request already answered (message starts with
        /// ':') is left alone, so a double tap cannot send a second response or overwrite
        /// a txid that is already recorded.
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
        /// ★★ V-2 (#46 loop, 2026-08-29) — THE TIP'S NATIVE WALL.
        /// A tip is a payment: the WebView composes the amount and C# signs and
        /// broadcasts it. It had NO native confirm at all — no dialog and no auth step —
        /// which is a CLAUDE.md ground-rule breach on its own, and it is why the paste
        /// defect (V-1) was silent on this surface: the button label was the user's last
        /// look at the number.
        /// D-10 removed the old tip alert deliberately, because that alert was a REPORT
        /// of a payment already made. This is the opposite: a wall BEFORE the broadcast.
        /// Same dialog, same numbers, same PA1 auth step and the same in-flight latch as
        /// Send and Pay. Damir, 2026-08-29: the native dialog IS the tip's review step.
        /// Returns false when the user cancels, when another confirm holds the latch, or
        /// when the dialog cannot be shown — the caller broadcasts nothing on false.
        /// </summary>
        public static async Task<bool> confirmTip(SpixiContentPage page, string addr, IxiNumber amount, IxiNumber fee)
        {
            if (!acquireConfirm())
            {
                return false;
            }
            try
            {
                return await confirmAndAuth(page, addr, amount, fee);   // sweep A-9: confirmAndAuth composes the recipient block
            }
            finally
            {
                releaseConfirm();
            }
        }

        /// <summary>
        /// The NATIVE confirm + the PA1 auth step. The dialog shows the recipient, the
        /// amount and the fee from C#'s OWN parse — never WebView-composed text beyond
        /// the values this class validated. Existing lang keys only.
        /// </summary>
        /* ★ HANDOVER SWEEP A-9 / I-2 — THE RECIPIENT LINE IS BUILT HERE.
         * This method takes the ADDRESS, not a display string, and composes the
         * recipient block itself. No call site can leave the address out.
         * handlePayRequest used to pass a bare nickname, so on that one path the dialog
         * named a payee and showed no address at all.
         * Every caller passes C#'s own base58 rendering of the value that is signed.
         * recipientDisplay puts the contact nickname above it, sanitised and clamped by
         * displayName, so peer text cannot forge a line, cannot reorder the dialog and
         * cannot push the fee line out of view. */
        private static async Task<bool> confirmAndAuth(SpixiContentPage page, string address, IxiNumber amount, IxiNumber fee)
        {
            string title = SpixiLocalization._SL("wallet-send2-confirm-title");   // "You are about to send"
            string body = Utils.amountToLocalizedDisplayString(amount) + " IXI\n→ " + recipientDisplay(address) + "\n\n"
                + SpixiLocalization._SL("wallet-send2-info") + " "
                + Utils.amountToLocalizedDisplayString(fee) + " "
                + SpixiLocalization._SL("wallet-send2-feeinfo");
            // Loop MAJOR fix: route via displaySpixiAlert. Overlay-presented pages
            // (#225: every conversation) are NOT in the navigation tree, and a direct
            // DisplayAlert on an unattached page is LOST (SpixiContentPage:2536 rule).
            bool ok = false;
            try
            {
#if WINDOWS
                /* ★ fixb2 item 4 (#1633): on Windows Enter alone must not send. Switch ON (and the alert drop of Session
                 * Safety on — FixB2Rules.useSafeDialog): SConfirm's safe-default dialog — the same title, body and button
                 * texts; Cancel is the default (Close) button; ONLY the send (Primary) button is yes; Esc, a closed dialog,
                 * a second dialog and every error are Cancel. Switch OFF = the old call. ONLY this dialog changes: nothing
                 * signed or sent, no text, not the auth step below, not the order confirm → auth → send. */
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
                return true;   // Plugin.Fingerprint is skipped on WinUI — the app-lock rule (LockPage:382)
            }
            try
            {
                bool available = await CrossFingerprint.Current.IsAvailableAsync(true);
                if (!available)
                {
                    return true;   // no auth hardware → the explicit native confirm stands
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

        // nickname + the FULL address when the target is a contact; the bare address
        // otherwise. The address is ALWAYS shown — that is the confirm's whole point.
        // ★ Sweep A-9: that sentence is now ENFORCED, not claimed (#772). confirmAndAuth
        // is the only caller and it always passes an address, so the return value always
        // ends with the address. The nickname is peer text and goes through displayName.
        private static string recipientDisplay(string addr)
        {
            try
            {
                Friend? f = FriendList.getFriend(new Address(addr));
                if (f != null)
                {
                    // the ONE peer-controlled value in this dialog — bounded to one line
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

        /* ★ HANDOVER SWEEP A-9 / I-2 — THE ONE SANITISER FOR PEER TEXT IN A MONEY DIALOG.
         *
         * `Friend.nickname` is written verbatim from peer bytes (Ixian-Core
         * CoreStreamProcessor → FriendList.setNickname): no length bound, no character
         * filter, and no sanitiser exists anywhere in Spixi/Utils. It is the only value
         * in the native confirm that a peer controls, so it is reduced to ONE short line:
         *   · the character test is a WHITELIST by Unicode category, so an unknown
         *     character is dropped and never admitted. That removes line and paragraph
         *     separators, every control character, and the bidirectional overrides that
         *     can reverse the address printed under it.
         *   · runs of whitespace collapse to one space, so a nickname cannot pad the
         *     dialog and push the fee line out of view.
         *   · the result is clamped to NICKNAME_DISPLAY_MAX characters.
         * Because no line break can survive, the nickname always renders as one line and
         * the address line below it can be neither forged nor displaced. The clamp is
         * also shorter than the shortest wallet address — the smallest address version is
         * 33 bytes, about 45 base58 characters (Ixian-Core Address.addressVersionLengths)
         * — so a nickname cannot render a complete address either.
         * ⚠ This is DISPLAY ONLY. Nothing here reaches a transaction: the amount, the fee
         * and the recipient are computed elsewhere and are untouched. */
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

        // The whitelist. A character is kept only when its Unicode category is named
        // here; anything else — control, format, line and paragraph separator, private
        // use, unassigned — is refused. Marks are kept because they carry accents and
        // Indic vowel signs. A space is refused here on purpose: displayName turns it
        // into the collapsed separator instead.
        // ⚠ Surrogates are kept so that emoji outside the basic plane survive. A
        // non-BMP FORMAT character therefore also survives, because its two halves are
        // surrogates. That residual is bounded and harmless here: it cannot produce a
        // line break, and the clamp bounds how many characters can enter the dialog.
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
