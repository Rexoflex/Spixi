using IXICore;
using IXICore.Meta;
using IXICore.Network;
using IXICore.SpixiBot;
using IXICore.Streaming;
using Spixi;
using SPIXI.MiniApps;
using SPIXI.Lang;
using SPIXI.Meta;
using SPIXI.VoIP;
using System.Text;
using IXICore.Streaming.Models;
using System.IO;
using System;
using System.Collections.Generic;
using Microsoft.Maui.ApplicationModel;
using System.Threading;
using System.Threading.Tasks;   // F5-1 r2 (loop A-2): the deferred VoIP handling hops back off the UI thread
using System.Linq;

namespace SPIXI
{    
    partial class StreamProcessor : CoreStreamProcessor
    {
        public StreamProcessor(PendingMessageProcessor pendingMessageProcessor, StreamCapabilities streamCapabilities) : base(pendingMessageProcessor, streamCapabilities)
        {
        }

        // Called when receiving file headers from the message recipient
        public static void handleFileHeader(Address sender, SpixiMessage data, byte[] message_id, Address? group_sender_address)
        {
            Friend friend = FriendList.getFriend(sender);
            if (friend != null)
            {
                FileTransfer transfer = new FileTransfer(data.data);
                // ★ S9 A-6 (#1245): the peer's name is SANITIZED before it is stored or shown (a plain leaf on every OS)
                transfer.fileName = PhotoRules.SafeFileName(transfer.fileName);

                string message_data = string.Format("{0}:{1}:{2}", transfer.uid, transfer.fileName, transfer.fileSize);
                string album = transfer.groupId.Length > 0 ? PhotoRules.groupArg(transfer.groupId, transfer.groupIndex, transfer.groupCount, transfer.captionId) : "";
                FriendMessage fm = SPhotoGroups.staged(sender.ToString(), Crypto.hashToString(message_id), album,
                    () => Node.addMessageWithType(message_id, FriendMessageType.fileHeader, sender, data.channel, message_data, false, group_sender_address), out bool drawnWithAlbum);
                if (P1Perf.enabled)   // ★ 7b #46 r1 (A-NIT1)
                {
                    P1Perf.line("filehdr rx stored=" + (fm != null ? "1" : "0") + " ch=" + data.channel);   // ★ 7b (#1222): a flag + the channel number
                }
                if (fm != null)
                {
                    // TODO this can probably be removed now
                    fm.transferId = transfer.uid;
                    fm.filePath = transfer.fileName;
                    fm.fileSize = transfer.fileSize;
                    IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, transfer.channel);
                    /* ★ S11 C (#1262): Settings › Privacy "Download photos automatically" (default OFF — returns at once).
                     * An INCOMING row only; the decision + the accept (the tap's path, main thread) live in SingleChatPage. */
                    if (!fm.localSender)
                    {
                        SingleChatPage.maybeAutoDownload(friend, fm, data.channel);
                    }
                }
                /* ★ S11 G (#1258): the offer's small PREVIEW (the 0e85a4b8 field our reader bounds at 64 KB) is kept only for an
                 * INCOMING row Core stored, only when S11MediaRules.offerPreviewAccept takes it (≤ 8 KB, a JPEG by its head and its
                 * frame header, ≤ 256 px), in the process's bounded IN-MEMORY cache (first writer wins — a replayed header cannot
                 * swap it); an open chat is told on the main thread (it re-encodes it through the bounded decoder before the
                 * shell sees anything — SingleChatPage.offerPreviewArrived). Never logged, never stored on disk. */
                if (fm != null && !fm.localSender && fm.id != null && transfer.preview != null
                    && S11MediaRules.offerPreviews.put(S11MediaRules.offerKey(sender.ToString(), Crypto.hashToString(fm.id)), transfer.preview))
                {
                    FriendMessage offer = fm;
                    int offerChannel = data.channel;
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try
                        {
                            Utils.getChatPage(friend)?.offerPreviewArrived(offer, offerChannel);
                        }
                        catch (Exception e)
                        {
                            Logging.warn("File header: the offer preview could not be shown (" + e.GetType().Name + ")");
                        }
                    });
                }
                /* The group of a photo is remembered only AFTER Core stored an INCOMING row (a replayed id that names MY row, or a refused
                 * store, records nothing); the first writer wins; `from` = the row's sender, so only that sender's text can be its caption.
                 * An open chat gets the row again only when what it drew (with the album or without) is not what is recorded now. */
                if (fm != null && !fm.localSender && fm.id != null && album.Length > 0)
                {
                    string from = group_sender_address != null ? group_sender_address.ToString() : sender.ToString();
                    if (SPhotoGroups.set(sender.ToString(), Crypto.hashToString(fm.id), album, from) != drawnWithAlbum)
                    {
                        FriendMessage stored = fm;
                        int channel = data.channel;
                        MainThread.BeginInvokeOnMainThread(() =>
                        {
                            try
                            {
                                Utils.getChatPage(friend)?.refreshFileRow(stored, channel);
                            }
                            catch (Exception e)
                            {
                                Logging.warn("File header: the group re-push failed (" + e.GetType().Name + ")");
                            }
                        });
                    }
                }
            }
            else
            {
                Logging.error("Received File Header from an unknown friend.");
            }
        }

        // Called when accepting a file
        public static void handleAcceptFile(Address sender, SpixiMessage data)
        {
            Friend friend = FriendList.getFriend(sender);
            if (friend != null)
            {
                Logging.info("Received accept file");

                try
                {
                    using (MemoryStream m = new MemoryStream(data.data))
                    {
                        using (BinaryReader reader = new BinaryReader(m))
                        {
                            string uid = reader.ReadString();

                            TransferManager.receiveAcceptFile(friend, uid);
                        }
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occured while handling accept file from bytes: " + e);
                }
            }
            else
            {
                Logging.error("Received accept file from an unknown friend.");
            }
        }

        public static void handleRequestFileData(Address sender, SpixiMessage data)
        {
            Friend? friend = FriendList.getFriend(sender);
            if (friend != null)
            {
                Logging.trace("Received request file data");

                try
                {
                    using (MemoryStream m = new MemoryStream(data.data))
                    {
                        using (BinaryReader reader = new BinaryReader(m))
                        {
                            string uid = reader.ReadString();
                            ulong packet_number = reader.ReadUInt64();

                            TransferManager.sendFileData(friend, uid, packet_number);
                        }
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Exception occured while handling request file data from bytes: " + e);
                }

            }
            else
            {
                Logging.error("Received request file data from an unknown friend.");
            }
        }

        public static void handleFileData(Address sender, SpixiMessage data)
        {
            Friend friend = FriendList.getFriend(sender);
            if (friend != null)
            {
                TransferManager.receiveFileData(data.data, sender);
                /* ★ S11 G3 (#1263 MINOR-6): called after EVERY data packet; the one that COMPLETES an incoming transfer has removed it from the running set
                 * by now (receiveFileData → completeFileTransfer) — a waiting automatic photo may take its slot. Returns at
                 * once while nothing waits (one volatile read per packet); the re-admission runs on the main thread. */
                SingleChatPage.autoDownloadSlotMaybeFree();
            }
            else
            {
                Logging.error("Received file data from an unknown friend.");
            }
        }

        public static void handleFileFullyReceived(Address sender, SpixiMessage data)
        {
            var uid = Crypto.hashToString(data.data);
            var ft = TransferManager.getOutgoingTransfer(uid);
            if (ft != null && ft.groupAddress != null)
            {
                Friend? friend = FriendList.getFriend(ft.groupAddress);
                if (friend != null && friend.type == FriendType.Group)
                {
                    var chat_message = friend.getMessages(ft.channel)?.Find(x => x.localSender && x.transferId == uid);   // ★ S9 #46 r4: MY outgoing row only
                    if (chat_message != null)
                    {
                        friend.addReaction(sender, new ReactionMessage(chat_message.id, "fileReceived:"), ft.channel);
                        /* ★★ Damir on device: *"the downloaded only shown in long press after
                         * refresh, it's not live as for delivered read."* That contrast is the
                         * whole diagnosis — delivered and read arrive as `msgReceived`, which
                         * re-pushes its reactions since the last round; a DOWNLOAD arrives here,
                         * as `fileFullyReceived`, and this method wrote the reaction and told the
                         * UI nothing. Same push, same reason: the long-press detail is built from
                         * `addReactions` and only a full history load emitted it. */
                        UIHelpers.updateReactions(friend, ft.channel, chat_message.id);
                        UIHelpers.flagChatsUnlessHomeLive();   // ★ #1166 P-03: updateReactions re-pushed the row (HomePage.updateChat) — no full flush
                        if (chat_message.completed)
                        {
                            TransferManager.completeFileTransfer(sender, uid);
                        }
                    }
                }

                return;
            }

            TransferManager.completeFileTransfer(sender, uid);
        }

        // Called when an encryption key is received from the S2 server, as per step 4 of the WhitePaper
        /*private static void sendRsaEncryptedMessage(StreamMessage msg, string key, RemoteEndpoint endpoint)
        {
        // TODO TODO use transaction code for S2
            using (MemoryStream m = new MemoryStream())
            {
                using (BinaryWriter writer = new BinaryWriter(m))
                {
                    writer.Write(msg.getID());
                    writer.Write(msg.recipientAddress);
                    writer.Write(msg.transactionID);
                }
            }
            Console.WriteLine("Sending encrypted message with key {0}", key);

                    using (MemoryStream m = new MemoryStream())
                    {
                        using (BinaryWriter writer = new BinaryWriter(m))
                        {
                            writer.Write(msg.getID());
                            writer.Write(msg.recipientAddress);
                            writer.Write(msg.transactionID);

                            byte[] encrypted_message = CryptoManager.lib.encryptDataS2(msg.data, key);
                            int encrypted_count = encrypted_message.Count();

                            writer.Write(encrypted_count);
                            writer.Write(encrypted_message);

                            byte[] ba = ProtocolMessage.prepareProtocolMessage(ProtocolMessageCode.s2data, m.ToArray());
                            socket.Send(ba, SocketFlags.None);


                            // Update the DLT transaction as well
                            Transaction transaction = new Transaction(0, msg.recipientAddress, IxianHandler.getWalletStorage().address);
                            transaction.id = msg.transactionID;
                            //transaction.data = Encoding.UTF8.GetString(checksum);
                            //ProtocolMessage.broadcastProtocolMessage(ProtocolMessageCode.updateTransaction, transaction.getBytes());

                        }
                    }
        }*/

        /// <summary>
        /// ★ #978 (#970) — a DECLINED requester's re-sent request is dropped here, BEFORE Core sees
        /// it: Core's handleRequestAdd would otherwise add the address as a NEW friend, save it and
        /// send it a nickname request (the AF.3 "the declined request came back").
        ///
        /// Narrow on purpose — ALL of these must hold, or the message goes to Core unchanged:
        ///   · the list is not empty (the second parse is paid only by someone who declined);
        ///   · the message is addressed to MY wallet (a bot-room relay is not a request to me);
        ///   · the sender is NOT a friend (anyone the user has since added is never dropped);
        ///   · the message is UNENCRYPTED and its SpixiMessage is requestAdd / requestAdd2 — the
        ///     one handshake an unknown address can send (a stranger has no keys with us);
        ///   · the sender is on the list (SRequestIgnore, canonical address form).
        /// Any parse failure lets the message through: a malformed packet is Core's to reject,
        /// and this filter must never be the reason a real message is lost. The log line names
        /// no address (O-26). Never throws.
        /// </summary>
        private const int REQUEST_PEEK_MAX_BYTES = 16384;
        private static bool isIgnoredRequest(byte[] bytes)
        {
            try
            {
                if (bytes == null || !SRequestIgnore.any())
                {
                    return false;
                }
                /* ★ #983 (review r1, MINOR-6): a contact request is a small signed packet (a public
                 * key and a signature — a few kilobytes at most); a file chunk is not. Anything
                 * larger is never a request, so it is not parsed a second time. */
                if (bytes.Length > REQUEST_PEEK_MAX_BYTES)
                {
                    return false;
                }
                StreamMessage peek = new StreamMessage(bytes);
                if (peek.sender == null || peek.recipient == null || peek.data == null)
                {
                    return false;
                }
                if (!IxianHandler.getWalletStorage().isMyAddress(peek.recipient))
                {
                    return false;
                }
                if (FriendList.getFriend(peek.sender) != null)
                {
                    return false;
                }
                if (peek.encryptionType != StreamMessageEncryptionCode.none)
                {
                    return false;
                }
                SpixiMessage sm = new SpixiMessage(peek.data);
                if (sm.type != SpixiMessageCode.requestAdd && sm.type != SpixiMessageCode.requestAdd2)
                {
                    return false;
                }
                if (!SRequestIgnore.contains(peek.sender))
                {
                    return false;
                }
                Logging.info("SRequestIgnore: a request from a declined address was dropped before Core.");
                return true;
            }
            catch (Exception e)
            {
                Logging.warn("SRequestIgnore: the request peek failed, the message goes to Core: " + e.GetType().Name);
                return false;
            }
        }

        // S2 data from clients and, with no endpoint, from the push server (StreamProcessor.PushServer.cs)
        private ReceiveDataResponse? receive(byte[] bytes, RemoteEndpoint endpoint, bool fireLocalNotification, bool alert)
        {
            // ★ S8 (#1229): [P1] mailbox probe — the only null-endpoint caller is OfflinePushMessages.cs:165 (dev only, no-op otherwise)
            int p1Cls = endpoint == null ? PushFetchProbe.note(bytes) : PushFetchProbe.ClsOff;
            if (isIgnoredRequest(bytes))
            {
                return null;
            }
            ReceiveDataResponse? rdr = base.receiveData(bytes, endpoint);
            if (rdr == null)
            {
                return rdr;
            }
            if (p1Cls != PushFetchProbe.ClsOff && rdr.spixiMessage != null)
            {
                PushFetchProbe.noteCode(p1Cls, (int)rdr.spixiMessage.type);   // ★ S8 (#1229): the type of a rep / reid entry
            }

            StreamMessage message = rdr.streamMessage;
            SpixiMessage spixi_message = rdr.spixiMessage;
            Friend? friend = rdr.friend;
            Address sender_address = rdr.senderAddress;
            Address? group_sender_address = rdr.groupSenderAddress;

            if (friend != null)
            {
                if (friend.type == FriendType.Normal)
                {
                    PresenceDisplay.noteHeard(friend, message.timestamp);   // ★ #1103: a message is a sighting (at ITS creation time)
                }
                if (endpoint != null)
                {
                    // Update friend's last seen and relay if offline
                    if (!friend.online)
                    {
                        friend.updatedStreamingNodes = Clock.getNetworkTimestamp();
                        friend.relayNode = new Peer(endpoint.getFullAddress(true), endpoint.serverWalletAddress, Clock.getTimestamp(), Clock.getTimestamp(), Clock.getTimestamp(), 0);
                        friend.online = true;
                    }
                }
            }

            /* ═══ ★★★ THE CHANNEL, AND IT IS NO LONGER A LITERAL ZERO ════════════════
             *
             * This was `int channel = 0;` and NOTHING reassigned it. FIVE things below
             * then acted on that zero: the delivery receipt we send back (three call
             * sites), the remote delete, the reaction push, the receipt lookup, and the
             * bot action. Each one carries its own note. A bot room stores its messages
             * under `botInfo.defaultChannel` (SingleChatPage), so in any room on a channel
             * other than 0 every one of them named the wrong channel.
             *
             * ★ ROUND 2 (review-cs MINOR-1): the fifth reader is
             * `onBotAction(spixi_message.data, friend, channel)` at the botAction case
             * below. The old header named four and analysed four. `onBotAction` declares
             * `int channel_id` and does not read it, so it is INERT today — but the
             * guarantee is what the next reader will trust, so it names five.
             *
             * `SpixiMessage.channel` is the channel the SENDER used: the correct start value
             * for all of them. A message that carries no channel still reads 0, exactly the
             * old behaviour, so a peer on an older build loses nothing.
             *
             * ⚠ The msgReceived note below said the lookup "used the RECEIPT's channel".
             * It did not, until this line. Read that note with this one.
             *
             * ★ ROUND 2 (review-cs MINOR-6) — THE NULL PAYLOAD IS TESTED ONCE, AND THE
             * MESSAGE RETURNS. The declaration used to carry its own null test inside a
             * ternary, defended as keeping the assignment outside the try safe. That half
             * was true, and it bought nothing: `switch (spixi_message.type)` on the next
             * line dereferenced the same reference unconditionally, so a null payload
             * still threw — one line later, inside the try, where the outer catch
             * swallowed it as an unnamed exception. The guard bought a caught exception
             * instead of an uncaught one; it did not make a null payload survivable.
             * A null SpixiMessage has nothing for the switch to act on, and the switch is
             * the whole remaining body, so the honest answer is one named warning and the
             * same return value the catch produced.
             * ⚠ PIN OWNER: `smoke-test.mjs:18833` anchors this block on the OLD ternary
             * text and goes RED here. Re-anchor it on the plain declaration below — and
             * do not quote that statement in prose anywhere, or the anchor matches a
             * comment again. */
            if (spixi_message == null)
            {
                Logging.warn("receiveData: the SpixiMessage payload is null. The message is ignored.");
                return rdr;
            }
            if (OpenFail.take(rdr, fireLocalNotification, alert)) { return rdr; }
            int channel = spixi_message.channel;
            try
            {
                switch (spixi_message.type)
                {
                    case SpixiMessageCode.requestFundsResponse:
                        {
                            /* ★ W11 (Session AD, blocker): the payer's answer to MY payment request.
                             * The whole body used to sit inside `if (chat_page != null)`, so an
                             * answer that arrived while this conversation was NOT open changed
                             * nothing — the request stayed "pending" for ever on the requester's
                             * side. (Core's handleRequestFundsResponse already requests the channel
                             * write before this runs, so an OPEN conversation's mutation was
                             * persisted; the closed one never happened — loop r2 corrected the
                             * first draft of this note, #772.) The store is now mutated whenever
                             * the id names MY OWN UNANSWERED REQUEST; only the UI push is gated on
                             * an open page, and the chats row is refreshed either way. Nothing is
                             * signed or broadcast here: this is the requester recording the payer's
                             * txid (or decline) against the request.
                             * ★ F3 GUARD 1 of 3. A garbage packet leaves `data` null and
                             * `Encoding.UTF8.GetString(null)` throws ArgumentNullException on
                             * the NETWORK thread. That is the exception in Damir's crash log. */
                            string msg_id_tx_id = safeString(spixi_message.data);
                            if (msg_id_tx_id.Length == 0)
                            {
                                Logging.warn("requestFundsResponse: empty payload, ignored.");
                                break;
                            }
                            string[] msg_id_tx_id_split = msg_id_tx_id.Split(':');
                            byte[] msg_id;
                            string? tx_id = null;
                            if (msg_id_tx_id_split.Length == 2)
                            {
                                msg_id = Crypto.stringToHash(msg_id_tx_id_split[0]);
                                tx_id = msg_id_tx_id_split[1];
                            }
                            else
                            {
                                msg_id = Crypto.stringToHash(msg_id_tx_id);
                            }

                            /* ★ F3 GUARD 2 of 3. `msg` is DECLARED nullable and was then
                             * dereferenced twice. `getMessages` can also return null. A peer
                             * that answers a request we no longer hold took the whole
                             * receiveData switch down on the network thread.
                             * ⚠ The status push below needs no message. It runs either way,
                             * so a missing local copy costs the UI update of nothing.
                             * Requests are 1:1 messages on channel 0 (SPayments refuses groups),
                             * which is why this reads channel 0 and not the wire channel. */
                            /* ★ #46 loop (auditor A, MAJOR-1): the baseline ran this mutation only
                             * while the chat was open, and W11 removed that gate — so the id-only
                             * Find became a peer-writable slot on disk: a packet naming ANY of my
                             * channel-0 message ids (a text of mine, an already-answered request)
                             * would have rewritten that row's text with the peer's string, or
                             * marked a request "paid" with an unrelated txid from my activity
                             * store. The predicate is now the PAYER side's own (SPayments
                             * sendRequestFundsResponse): a requestFunds row, MINE, still
                             * unanswered. Anything else is a miss → logged as no local message. */
                            FriendMessage? msg = friend.getMessages(0)?.Find(x => x.id != null && x.id.SequenceEqual(msg_id)
                                && x.type == FriendMessageType.requestFunds && x.localSender
                                && x.message != null && !x.message.StartsWith(":"));

                            /* ★ loop r2 (break-my-verdict): a txid the peer sent is STORED and then
                             * parsed by every later render (`Transaction.txIdLegacyToV8`, which throws
                             * on garbage) — the per-row catch dropped MY request card on every open
                             * and the live path skipped the row refresh. Validate BEFORE anything is
                             * stored or pushed; a txid that does not parse is a garbage packet. */
                            if (tx_id != null)
                            {
                                try
                                {
                                    Transaction.txIdLegacyToV8(tx_id);
                                }
                                catch (Exception)
                                {
                                    Logging.warn("requestFundsResponse: unparseable txid, ignored.");
                                    break;
                                }
                            }
                            string status = SpixiLocalization._SL("chat-payment-status-pending");
                            if (tx_id != null)
                            {
                                if (msg != null)
                                {
                                    msg.message = ":" + tx_id;
                                }
                            }
                            else
                            {
                                tx_id = "";
                                status = SpixiLocalization._SL("chat-payment-status-declined");
                                if (msg != null)
                                {
                                    msg.message = "::" + msg.message; // declined
                                }
                            }
                            if (msg == null)
                            {
                                // loop r2: a miss changes NOTHING — not the store, not the card. The
                                // baseline pushed the status regardless ("needs no message"), which let
                                // a peer flip any request card by id in an OPEN conversation.
                                Logging.warn("requestFundsResponse: no local unanswered request for this id.");
                                break;
                            }
                            // W11: the answer survives a load, a chat re-open and an app restart (Core requests the same write in handleRequestFundsResponse)
                            CoreMessageWriter.arrivals.note(friend.walletAddress.ToString(), 0, msg, CoreMessageWriter.nowMs(), true);
                            IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, 0);

                            var chat_page = Utils.getChatPage(friend);
                            if (chat_page != null)
                            {
                                byte[]? b_tx_id = !string.IsNullOrEmpty(tx_id) ? Transaction.txIdLegacyToV8(tx_id) : null;
                                chat_page.updateRequestFundsStatus(msg_id, b_tx_id, status);
                            }
                            UIHelpers.refreshChatRow(friend);
                        }
                        break;

                    case SpixiMessageCode.fileHeader:
                        {
                            handleFileHeader(sender_address, spixi_message, message.id, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.acceptFile:
                        {
                            handleAcceptFile(sender_address, spixi_message);
                        }
                        break;

                    case SpixiMessageCode.requestFileData:
                        {
                            handleRequestFileData(sender_address, spixi_message);
                        }
                        break;

                    case SpixiMessageCode.fileData:
                        {
                            handleFileData(sender_address, spixi_message);
                        }
                        break;

                    case SpixiMessageCode.fileFullyReceived:
                        {
                            handleFileFullyReceived(sender_address, spixi_message);
                        }
                        break;

                    case SpixiMessageCode.appData:
                        {
                            // app data received, find the session id of the app and forward the data to it
                            handleAppData(sender_address, spixi_message.data, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.appRequest:
                        {
                            // app request received
                            // #574 ①: the SEND time rides along — see handleAppRequest.
                            handleAppRequest(message.id, sender_address, message.recipient, spixi_message.data, message.timestamp);
                        }
                        break;

                    case SpixiMessageCode.appRequestAccept:
                        {
                            handleAppRequestAccept(sender_address, spixi_message.data, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.appRequestReject:
                        {
                            handleAppRequestReject(sender_address, spixi_message.data, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.appEndSession:
                        {
                            handleAppEndSession(sender_address, spixi_message.data, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.requestAdd:
                    case SpixiMessageCode.requestAdd2:
                        {
                            if (friend.approved)
                            {
                                Node.addMessageWithType(new byte[] { 1 }, FriendMessageType.standard, friend.walletAddress, 0, string.Format(SpixiLocalization._SL("global-friend-request-connected"), friend.nickname));
                            }
                            else
                            {
                                Node.addMessageWithType(message.id, FriendMessageType.requestAdd, sender_address, 0, "");
                            }

                            UIHelpers.shouldRefreshContacts = true;

                            CoreProtocolMessage.resubscribeEvents();
                            CoreStreamProcessor.fetchFriendsPresence(friend, true);
                        }
                        break;

                    case SpixiMessageCode.acceptAdd:
                    case SpixiMessageCode.acceptAdd2:
                        {
                            Node.addMessageWithType(new byte[] { 1 }, FriendMessageType.standard, friend.walletAddress, 0, string.Format(SpixiLocalization._SL("global-friend-request-connected"), friend.nickname));
                            CoreProtocolMessage.resubscribeEvents();
                            CoreStreamProcessor.fetchFriendsPresence(friend, true);
                        }
                        break;

                    case SpixiMessageCode.keys2:
                        {
                            CoreStreamProcessor.fetchFriendsPresence(friend, true);
                        }
                        break;

                    case SpixiMessageCode.acceptAddBot:
                        {
                            Node.addMessageWithType(new byte[] { 1 }, FriendMessageType.standard, friend.walletAddress, 0, string.Format(SpixiLocalization._SL("global-friend-request-connected"), friend.nickname));
                            var chat_page = Utils.getChatPage(friend);
                            if (chat_page != null)
                            {
                                MainThread.BeginInvokeOnMainThread(() =>
                                {
                                    chat_page.convertToBot();
                                });
                            }
                        }
                        break;

                    case SpixiMessageCode.botAction:
                        onBotAction(spixi_message.data, friend, channel);
                        break;

                    case SpixiMessageCode.msgTyping:
                        // ★ C21 (Session AD): in a room the TYPIST is the group-sender, not the room
                        // ★ S8 (#1234): typing indicators OFF → an incoming typing is not shown (reciprocal)
                        if (PrivacyRules.showsTyping(SPrivacyPrefs.typingIndicators))
                        {
                            if (!SAgentWork.speaks(friend)) handleFriendIsTyping(friend, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.avatar: SAvatarHeal.answered(friend, group_sender_address);
                        /* ★ S8 (#1231): a GROUP's picture comes from its OWNER only. Core (CoreStreamProcessor.cs:813-890) hands
                         * a group-addressed message over with sender_address = the group and group_sender_address = the
                         * stream sender, or — when the owner relayed it with spixi_message.groupSenderAddress — the REAL
                         * sender. The owner's own picture (CoreStreamProcessor.sendAvatar(member, group), :2323) arrives
                         * straight from the owner with no groupSenderAddress, so group_sender_address IS the owner. A
                         * member's picture relayed by the owner names that member → dropped. A Group friend is not a bot
                         * (setGroupMode), so FriendList.setAvatar (FriendList.cs:136) would store ANY member's group-addressed
                         * picture as the group's. GroupAvatarRule (csh). No address in the line. */
                        if (friend != null && !GroupAvatarRule.accept(friend.type == FriendType.Group, group_sender_address?.addressNoChecksum, groupOwnerBytes(friend)))
                        {
                            Logging.warn("avatar: a group picture from a non-owner was dropped");
                            break;
                        }
                        if (spixi_message.data != null && spixi_message.data.Length < 500000)
                        {
                            byte[] resized_avatar = SFilePicker.ResizeImage(spixi_message.data, 128, 128, 100);
                            FriendList.setAvatar(sender_address, spixi_message.data, resized_avatar, group_sender_address);
                            UIHelpers.shouldRefreshContacts = true;
                            /* ★ E-W2 (#1114 (2)): the list re-flushes on the flag above, but an OPEN chat heard the avatar only
                             * at load — re-push its header (the chat-info pane already re-reads it every second). 1:1 and the
                             * group's own avatar only; a group MEMBER's avatar (group_sender_address) is not the header. */
                            if (group_sender_address == null && friend != null)
                            {
                                Friend changed = friend;
                                MainThread.BeginInvokeOnMainThread(() =>
                                {
                                    try
                                    {
                                        Utils.getChatPage(changed)?.pushHeaderAvatar();
                                    }
                                    catch (Exception e)
                                    {
                                        Logging.warn("avatar re-push failed: " + e.GetType().Name);
                                    }
                                });
                            }
                            else if (friend != null && friend.type == FriendType.Group)
                            {
                                // ★ S8 (#1231): a GROUP's own picture (owner-only, above — group_sender_address = the owner) re-pushes its open chat's header too
                                Friend changedGroup = friend;
                                MainThread.BeginInvokeOnMainThread(() =>
                                {
                                    try
                                    {
                                        Utils.getChatPage(changedGroup)?.pushHeaderAvatar();
                                    }
                                    catch (Exception e)
                                    {
                                        Logging.warn("group avatar re-push failed: " + e.GetType().Name);
                                    }
                                });
                            }
                            /* ★ #1191 (#1173 (5), W-AVATAR; re-confirmed #1174): the chats list repainted at once (P-04), but an
                             * OPEN group / bot chat kept a MEMBER's old picture until reopen — nothing reached it. The picture's
                             * address is the one Core stored it under (FriendList.setAvatar, Ixian-Core FriendList.cs:144-151:
                             * the real sender for a bot room, else the stream's sender — a contact's own 1:1 avatar message,
                             * which also feeds the rooms that contact is in). Every open multi chat that shows that member gets
                             * the EXISTING per-address push `setAvatarFor` (no new verb; the page's own once-per-document ledger
                             * drops an unchanged picture). Navigation stack + WebView → MAIN THREAD. No log line with the address. */
                            Address memberAddress = (friend != null && friend.bot && group_sender_address != null) ? group_sender_address : sender_address;
                            MainThread.BeginInvokeOnMainThread(() =>
                            {
                                try
                                {
                                    foreach (SingleChatPage page in Utils.getChatPages())
                                    {
                                        page.refreshMemberAvatar(memberAddress);
                                    }
                                }
                                catch (Exception e)
                                {
                                    Logging.warn("member avatar re-push failed: " + e.GetType().Name);
                                }
                            });
                        }
                        else
                        {
                            //FriendList.setAvatar(sender_address, null, null, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.requestFunds:
                        // ★ F3 GUARD 3 of 3 — same null payload, same exception.
                        Node.addMessageWithType(message.id, FriendMessageType.requestFunds, sender_address, 0, safeString(spixi_message.data));
                        break;

                    case SpixiMessageCode.sentFunds:
                        CoreProtocolMessage.broadcastGetTransaction(spixi_message.data, 0, endpoint);
                        Node.addMessageWithType(message.id, FriendMessageType.sentFunds, sender_address, 0, Transaction.getTxIdString(spixi_message.data));
                        break;

                    case SpixiMessageCode.chat:
                        /* ★ #46 r1 (A-MINOR-2): a ONE-byte id is reserved for this device's own system lines ({1} {4} {5} {7},
                         * SystemLineRules) — a peer's chat with one would be drawn as a system chip. Dropped before Core
                         * stores it; no receipt (a receipt names the id, and the sender's own line {7} would take it). */
                        if (SystemLineRules.isReservedId(message.id))
                        {
                            Logging.warn("chat: a message with a reserved one-byte id was dropped");
                            return null;
                        }
                        // F3: a garbage packet leaves `data` null, and GetString(null) throws
                        // ArgumentNullException on the network thread. Read it as empty instead.
                        Node.addMessageWithType(message.id, FriendMessageType.standard, sender_address, spixi_message.channel, safeString(spixi_message.data), false, group_sender_address, message.timestamp, fireLocalNotification, alert, 0);
                        if (friend != null && !friend.bot)
                        {
                            /* ★ THE DELIVERY RECEIPT WE SEND BACK, call 1 of 3. The sender looks its own
                             * copy up by id AND channel, so a receipt that names channel 0 for a
                             * message stored on channel N finds nothing there. We store the
                             * message under `spixi_message.channel` on the line above, so the
                             * receipt must carry the same number. */
                            sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                        }
                        break;

                    case SpixiMessageCode.chatStream:
                        {
                            var csm = new ChatStreamMessage(spixi_message.data);
                            /* ★ #46 r1 (A-MINOR-2): a row under a reserved one-byte id — see the chat case.
                             * ★ S8 #46 r2 (M1): at ANY sequence — in a bot room Core stores a replace (sequence ≥ 1) whose id it
                             * does not hold as a NEW row (FriendList refuses only IsStream && Sequence > 0). A real id is a GUID
                             * (StreamMessage.cs:146), and an own edit never targets a system line (EditRules.canEdit). */
                            if (SystemLineRules.isReservedId(csm.MessageId))
                            {
                                Logging.warn("chatStream: a message with a reserved one-byte id was dropped");
                                return null;
                            }
                            /* ★★ #1199 (session 6b, CONTRACT 1b): AN EDIT OF A MESSAGE THIS DEVICE DOES NOT HOLD IS DROPPED.
                             * An edit is a chatStream REPLACE (the same id, sequence + 1, IsStream false). Core's
                             * FriendList.addMessageWithType looks the id up in the IN-MEMORY list only (the last ~100) and, on
                             * a miss, ADDS the message as NEW — so an edit of an older message (or of one deleted here) would
                             * appear as a fresh message at the bottom, with an unread count and a notification. Before Core
                             * is asked: a non-bot chat (a bot room re-serves its own history and streams its own updates),
                             * a replace (not a stream chunk) with a sequence above 0, whose id this channel does not hold →
                             * dropped, with the delivery receipt the "already have" branch below sends (the sender's copy is
                             * edited; nothing is pending for it here). A bot room is untouched; a first message (sequence 0)
                             * is untouched. Friend.getMessage reads the same in-memory list Core will (Friend.cs:926). */
                            /* ★ #46 r1 A MINOR-6 (an inherited belt): …and a replace whose existing row is NOT a text
                             * (standard) row is dropped too — Core's replace would rewrite a file header, a payment or a call
                             * row in place (a peer must not rewrite its own file / payment card into other text).
                             * ★ #46 r1 C NIT-4 (the receiver's decode): `new ChatStreamMessage(spixi_message.data)` above is
                             * Core's own parser (it throws on an oversized id / text — the catch below the switch logs it);
                             * the text is UTF-8 and its size check counts BYTES there and CHARS in addMessageWithType (cutover
                             * ask 3, inherited). */
                            /* ★ #46 r2 MINOR-1: …and a replace of one of this device's own fixed-id SYSTEM lines (the
                             * "connected" line {1}, the {4}/{5} carriers — UnreadRule.isSystemLineId) is dropped too. */
                            /* ★ #46 r3 MINOR-3: a STREAM chunk (IsStream, sequence above 0) in a non-bot chat appends to the row
                             * it names (FriendList.cs:290-300) — the same belt applies: never onto a system line or a non-text row
                             * (an unknown id stays Core's: a stream's first chunk is sequence 0, a gap is refused there). */
                            FriendMessage? existing = friend != null && csm.Sequence > 0 && csm.MessageId != null && (!csm.IsStream || !friend.bot)
                                ? friend.getMessage(spixi_message.channel, csm.MessageId) : null;
                            if (friend != null && !friend.bot && csm.Sequence > 0
                                && ((!csm.IsStream && existing == null)
                                    || (existing != null && (existing.type != FriendMessageType.standard || UnreadRule.isSystemLineId(existing.id)))))
                            {
                                Logging.warn("chatStream: an edit of a message this device does not hold (or not a text row) was dropped (seq=" + csm.Sequence + ")");
                                sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                                return null;
                            }
                            /* ★ #1208 (session 7): an edit never turns a row into or out of a VOICE message — a non-bot
                             * replace or stream chunk (Sequence > 0) onto a row whose text is an inline voice text, or a
                             * replace whose NEW text is one (VoiceCodec.tryPeekInline: the shape, no decode), is dropped like
                             * a non-text row above — receipt sent, nothing stored, no log (the drop above already logs its kind).
                             * ★ #46 r1 (auditor C MINOR-1): a STREAM chunk APPENDS (Core FriendList.cs:298 `message +=`), so a
                             * chunk whose COMBINED text would be voice-shaped is dropped too (the length test first: no
                             * concatenation past MaxTextChars — the peek would refuse it anyway). */
                            if (friend != null && !friend.bot && csm.Sequence > 0
                                && ((existing != null && VoiceCodec.tryPeekInline(existing.message, out _))
                                    || (!csm.IsStream && VoiceCodec.tryPeekInline(csm.Message, out _))
                                    || (csm.IsStream && existing != null
                                        && (existing.message?.Length ?? 0) + (csm.Message?.Length ?? 0) <= VoiceCodec.MaxTextChars
                                        && VoiceCodec.tryPeekInline(existing.message + csm.Message, out _))))
                            {
                                sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                                return null;
                            }
                            /* ★★ Damir P1 (#46 r2 MAJOR-1): a REPLACE keeps the message's time. Core's replace writes the
                             * timestamp it is given back onto the row (FriendList.cs:288 `tmp_msg.timestamp = timestamp`), and
                             * the envelope's `message.timestamp` is the EDIT's time — so the existing row's own time is passed
                             * (the sender's original time, the one the row shows). A new message / a stream chunk: as before. */
                            long csmTime = existing != null && !csm.IsStream ? existing.timestamp : message.timestamp;
                            var fm = Node.addMessageWithType(FriendMessageType.standard, sender_address, spixi_message.channel, csm, false, group_sender_address, csmTime, fireLocalNotification, alert, 0);
                            if (friend != null && !friend.bot)
                            {
                                if (fm == null)
                                {
                                    fm = friend.getMessage(spixi_message.channel, csm.MessageId);
                                    if (fm != null)
                                    {
                                        if (fm.sequence >= csm.Sequence)
                                        {
                                            // already have this message or a newer one, ignore
                                            // ★ THE DELIVERY RECEIPT, call 2 of 3 — same rule as the chat case.
                                            sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                                            return null;
                                        }
                                        else
                                        {
                                            // message is newer than what we have, with a sequence gap, wait for missing messages
                                            return null;
                                        }
                                    }
                                }
                                // ★ THE DELIVERY RECEIPT, call 3 of 3 — same rule as the chat case.
                                sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                            }
                        }
                        break;

                    case SpixiMessageCode.msgReceived:
                    case SpixiMessageCode.msgRead:
                        {
                            /* ═══ ★★★ ISSUE 1 (Damir on device) ══════════════════════════
                             * *"it shows 0 of XY delivered until I refresh the chat"*, and in
                             * a bot room *"it's always clock, when I refresh it updates."*
                             * Two faces of one gap in these six lines.
                             *
                             * ① THE CHANNEL. The lookup NOW uses the RECEIPT's channel; it
                             *    used a hardcoded 0. A bot room stores its messages under
                             *    `botInfo.defaultChannel` (SingleChatPage:786), so when the
                             *    receipt carries a different one `getMessage` returned null
                             *    and NOTHING was pushed — the clock simply stayed. Fall back
                             *    to a channel-wide resolve before giving up.
                             * ② THE COUNTS. Only `updateMessage` was pushed, which carries
                             *    the flags and nothing else. The delivery detail is built
                             *    from `addReactions`, which is emitted on a full history
                             *    load and nowhere else — so the counts were stale until the
                             *    chat was reopened. A receipt IS a reaction in a group; it
                             *    has to re-push them. */
                            int ch = channel;
                            var fm = friend.getMessage(ch, spixi_message.data);
                            if (fm == null)
                            {
                                ch = resolveMessageChannel(friend, spixi_message.data, channel);
                                if (ch != channel)
                                {
                                    fm = friend.getMessage(ch, spixi_message.data);
                                }
                            }
                            if (fm != null)
                            {
                                UIHelpers.updateMessage(friend, ch, fm);
                                // ② the counts behind the long-press detail
                                UIHelpers.updateReactions(friend, ch, fm.id);
                                UIHelpers.flagChatsUnlessHomeLive();   // ★ #1166 P-03: the tick moved on ONE row, and that row was just re-pushed (updateMessage → HomePage.updateChat)
                            }
                            else
                            {
                                UIHelpers.shouldRefreshContacts = true;   // nothing was pushed for a receipt we could not place — the flush stays the recovery
                            }
                        }
                        break;

                    case SpixiMessageCode.msgDelete:
                        {
                            /* ★ THE REMOTE DELETE. SingleChatPage.deleteMessage
                             * drops the push when `channel != selectedChannel`, so a literal 0
                             * left a deleted message on screen in every room on another
                             * channel. Start from the wire channel, then resolve by id.
                             * ⚠ Core handles the delete in `base.receiveData` above, so the
                             * message can already be gone from the store. The resolver then
                             * finds nothing and returns the wire channel, which is the best
                             * answer available. It is still correct when Core keeps the row. */
                            int delete_channel = resolveMessageChannel(friend, spixi_message.data, channel);
                            UIHelpers.deleteMessage(friend, delete_channel, spixi_message.data);
                            UIHelpers.shouldRefreshContacts = true;
                        }
                        break;

                    case SpixiMessageCode.msgReaction:
                        var reaction = new ReactionMessage(spixi_message.data); SLastMessage.settle(friend);   // one that comes late is not the last message
                        /* ★★ #1148 (3)+(4), = C-05: a reaction NEVER raises the unread count (it added 1 per reaction here —
                         * in a room per received:/seen: receipt too). A like / tip on MY message, from someone else, with the
                         * chat not open sets the chats-list HEART instead (SReactionFlags; UnreadRule.reactionRaisesDot,
                         * executed in scripts/csh); the flag rides the next chats flush (addChat's 13th arg). */
                        try
                        {
                            Address reactorAddr = group_sender_address != null ? group_sender_address : sender_address;
                            FriendMessage? target = friend.getMessage(resolveMessageChannel(friend, reaction.msgId, channel), reaction.msgId);
                            if (UnreadRule.reactionRaisesDot(reaction.reaction, target != null && target.localSender,
                                    reactorAddr != null && IxianHandler.getWalletStorage().isMyAddress(reactorAddr),
                                    UIHelpers.isMessageSeenNow(friend, resolveMessageChannel(friend, reaction.msgId, channel)))
                                && SReactionFlags.set(friend.walletAddress.ToString()))
                            {
                                /* ★ #1166 P-03: the heart rides the row push below (updateReactions → HomePage.updateChat
                                 * carries SReactionFlags.has as addChat's 13th arg, and the flag is set ABOVE it) — the
                                 * full flush is only the recovery when HomePage is not the live root (the line after the push). */
                            }
                        }
                        catch (Exception rex)
                        {
                            Logging.warn("reaction flag failed: " + rex.GetType().Name);
                        }
                        /* ★ THE REACTION PUSH — every emoji, like and tip. SingleChatPage.updateReactions
                         * gates on the same `channel == selectedChannel` test, so a literal 0
                         * dropped every live reaction in a room on another channel. The target
                         * message is still in the store here, so the resolver finds its real
                         * channel. */
                        UIHelpers.updateReactions(friend, resolveMessageChannel(friend, reaction.msgId, channel), reaction.msgId);
                        // CH8: reaction excerpt for the chats list (a reaction never becomes lastMessage)
                        UIHelpers.updateChatReaction(friend, group_sender_address != null ? group_sender_address : sender_address, reaction.reaction);
                        UIHelpers.flagChatsUnlessHomeLive();   // ★ #1166 P-03: the row (updateChat) and its reaction line (addChatReaction) were pushed — one row, no full flush
                        break;

                    case SpixiMessageCode.leaveConfirmed:
                        UIHelpers.shouldRefreshContacts = true;
                        break;

                    case SpixiMessageCode.nick:
                        /* ★ E-W3 [NICK] probe — TEMPORARY (#1114 (3): a first nick change from the iPhone never reached the
                         * Mac). One line per nick message that passed Core's checks, so the walk can tell "never arrived" from
                         * "arrived". No nick text, no address: an opaque contact number + the payload length. ("changed=yes/no"
                         * is not knowable here: Core's CoreStreamProcessor has already called FriendList.setNickname.) */
                        if (friend.type == FriendType.Normal)
                        {
                            Logging.info("[NICK] received c{0} len={1}", PresenceDisplay.probeIdOf(friend), spixi_message.data?.Length ?? -1);
                        }
                        if (friend.bot && group_sender_address != null)
                        {
                            // update UI with the new nick
                            Logging.info("Updating group chat nicks");
                            var nick = friend.users.getUser(group_sender_address).getNick();
                            UIHelpers.updateGroupChatNicks(friend, group_sender_address, nick);
                        }else
                        {
                            UIHelpers.shouldRefreshContacts = true;
                        }
                        break;

                    case SpixiMessageCode.getAppProtocols:
                        {
                            /* ★★ #1197 (session 6b, #1136 / #1189 (1)): THE CAPABILITY ANSWER. A peer asks which Spixi
                             * protocols this build speaks; the answer is "spixi.reply.1", "spixi.edit.1", "spixi.voice.1" (SpixiProtocols.ids, #1208).
                             * Only a known, approved, normal 1:1 contact (not a group, not a bot room, not a stranger or a
                             * pending request) gets one, at most once per address per 60 s (SpixiProtocols.claimAnswer: the
                             * rule + the limiter, executed in scripts/csh). Core already sent the delivery receipt for this
                             * message (CoreStreamProcessor.receiveData's default receipt branch). The answer is Core's own
                             * sender (CoreStreamProcessor.sendAppProtocols: an info message, no push). This app asks nobody
                             * yet and caches nothing (S7). The clock is monotonic (TickCount64): a wall-clock change never
                             * opens or closes the window. */
                            if (SpixiProtocols.claimAnswer(friend?.walletAddress.ToString(), friend != null,
                                    friend != null && friend.type == FriendType.Normal, friend != null && friend.bot,
                                    friend != null && friend.approved && friend.state == FriendState.Approved, Environment.TickCount64))   // ★ #46 r1 A MINOR-4: the house rule (SPayments.cs:113)
                            {
                                CoreStreamProcessor.sendAppProtocols(friend!, SpixiProtocols.ids());
                                P1Perf.line("cap answer sent");   // ★ 7b (#1222): fixed words
                            }
                        }
                        break;

                    case SpixiMessageCode.appProtocols:
                        handleAppProtocols(sender_address, new AppProtocolsMessage(spixi_message.data));
                        break;

                    case SpixiMessageCode.appProtocolData:
                        // app data received, find the protocol id of the app and forward the data to it
                        if (!SAgentWork.receive(friend, spixi_message.data, group_sender_address)) handleAppProtocolData(sender_address, spixi_message.data, group_sender_address);
                        break;

                    case SpixiMessageCode.transactionRequest:
                        {
                            var tr = new TransactionRequest(spixi_message.data);
                            var msgId = tr.RequestId;
                            if (tr.RequestId == null)
                            {
                                msgId = message.id;
                            }
                            Node.addMessageWithType(msgId, FriendMessageType.requestFunds, sender_address, 0, tr.Amount.ToString());
                            break;
                        }

                    case SpixiMessageCode.transactionSend:
                        {
                            var ts = new TransactionSend(spixi_message.data);
                            var msgId = ts.RequestId;
                            if (ts.RequestId == null)
                            {
                                msgId = message.id;
                            }
                            Node.addMessageWithType(msgId, FriendMessageType.sentFunds, sender_address, 0, ts.Transaction.getTxIdString());
                            UIHelpers.shouldRefreshTransactions = true;
                            break;
                        }

                    case SpixiMessageCode.createGroup:
                        {
                            writeAddedToGroupLine(friend, spixi_message.data, message.timestamp);   // ★ S8 (#1231); ★ #46 r2 (M3): the createGroup's own send time
                            UIHelpers.shouldRefreshContacts = true;
                            break;
                        }

                    case SpixiMessageCode.leave:
                        UIHelpers.shouldRefreshContacts = true;
                        break;
                }
            }catch(Exception e)
            {
                Logging.error("Exception occured in StreamProcessor.receiveData: " + e);
            }
            return rdr;
        }

        /** ★ S8 (#1231): the group's owner (its roster's first entry, Ixian-Core BotUsers.getOwner) as raw address bytes;
         *  null when the roster cannot answer (an empty roster throws in First()). */
        private static byte[]? groupOwnerBytes(Friend friend)
        {
            if (friend.type != FriendType.Group)
            {
                return null;
            }
            try
            {
                return friend.users?.getOwner()?.addressNoChecksum;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /* ★ S8 (#1231): "<name> added you to this group" — a system line in the group Core just joined, ONLY when that group
         * holds no message yet (a re-sent createGroup to a group with history adds nothing; a replayed older one never reaches
         * here — GroupChat.JoinGroup throws, Ixian-Core GroupChat.cs:76-80). The group = GroupChat.DeriveGroupAddress(the
         * sender's own address, cgm.randomId) — Core's own derivation (CoreStreamProcessor.cs:1575, GroupChat.cs:13), so the
         * sender IS the owner. The name = the contact's nickname as this device knows it (friend.nickname — ★ #46 r1: an empty
         * one writes "You were added to this group", GroupAvatarRule.addedLineText). Fixed id {7} (★ #46 r1: not Core's avatar
         * id {6}; UnreadRule.isSystemLineId / isAddedToGroupLineId): no unread count, no notification
         * (fire_local_notification false), no read receipt. Channel 0 = a group's default channel (BotChannels.hasChannel(0)).
         * No address and no name in a log line.
         * ★ S8 #46 r2 (M3): stamped with the createGroup StreamMessage's own timestamp (Clock.getNetworkTimestamp() seconds at
         * the sender, StreamMessage.cs:159 — the unit the chat case passes) — with 0 Core stamps the RECEIVE time (FriendList.cs:233),
         * so after an offline drain the line would sort below the group's first messages. */
        private static void writeAddedToGroupLine(Friend? friend, byte[]? data, long sentTimestamp)
        {
            try
            {
                if (friend == null || friend.publicKey == null || data == null)
                {
                    return;
                }
                CreateGroupMessage cgm = new CreateGroupMessage(data);
                Address groupAddress = GroupChat.DeriveGroupAddress(new Address(friend.publicKey), cgm.randomId);
                Friend? group = FriendList.getFriend(groupAddress);
                if (group == null || group.type != FriendType.Group)
                {
                    return;
                }
                List<FriendMessage>? stored = group.getMessages(0);
                if (!GroupAvatarRule.writesAddedLine(true, stored?.Count ?? -1, group.metaData.lastMessage != null))
                {
                    return;
                }
                // ★ #46 r1 (C-MAJOR-3 / A-NIT-1): the key + arg come from the pure rule (an empty name → the no-name key)
                GroupAvatarRule.AddedLine line = GroupAvatarRule.addedLineText(friend.nickname);
                string text = string.Format(SpixiLocalization._SL(line.key) ?? line.fallback, line.arg);
                Node.addMessageWithType(new byte[] { UnreadRule.AddedToGroupLineId }, FriendMessageType.standard, group.walletAddress, 0, text, false, null, sentTimestamp, false, false);
                Logging.info("createGroup: the added-to-group line was written");
            }
            catch (Exception e)
            {
                Logging.warn("createGroup: the added-to-group line failed (" + e.GetType().Name + ")");
            }
        }

        protected void handleFriendIsTyping(Friend friend, Address? typist = null)
        {
            /* ★ #1166 P-03: "typing…" is ONE row — both edges re-push that row (a lone addChat, getFriendMessageHelper reads
             * friend.isTyping) instead of raising the full-flush flag twice per typing burst. The flag is still the
             * recovery when HomePage is not the live root (UIHelpers.refreshChatRowLive). */
            friend.isTyping = true;
            UIHelpers.refreshChatRowLive(friend);

            /* ★ C-02 (#1245): ONE timer per peer, in our own concurrent map (not Core's shared `_typingTimers` List,
             * which every thread wrote and whose callback removed the FIRST timer, not its own). A new burst restarts
             * the peer's timer; a firing callback removes only its own entry and clears the row only when it was still
             * the current timer; the callback body runs in a try (an escaped Timer exception ends the process). */
            string typingKey;
            try { typingKey = friend.walletAddress.ToString(); } catch (Exception) { return; }
            typingTimers.restart(typingKey, 5000, () =>
            {
                friend.isTyping = false;
                UIHelpers.refreshChatRowLive(friend);
            });
            Utils.getChatPage(friend)?.showTyping(typist);
        }

        /* ★ C-02 (#1245): keyed by the peer's address TEXT — Core's Address has no value equality (reference keys
         * would never match the next burst's Address instance). Fixed-word log on a callback failure. */
        private static readonly AuditRules.KeyedTimers typingTimers =
            new AuditRules.KeyedTimers(e => Logging.warn("typing timer: the callback failed (" + e.GetType().Name + ")"));

        private static void handleAppProtocols(Address sender_address, AppProtocolsMessage data)
        {
            Friend? friend = FriendList.getFriend(sender_address);
            if (friend == null)
            {
                Logging.error("Received app protocols from an unknown contact.");
                return;
            }

            friend.supportedProtocols = data.protocolIds;
            friend.save();
            if (P1Perf.enabled)   // ★ 7b #46 r1 (A-NIT1)
            {
                P1Perf.line("cap answer rx n=" + (data.protocolIds?.Count ?? 0) + " voice=" + (SpixiProtocols.supports(data.protocolIds, SpixiProtocols.VoiceId) ? "1" : "0"));   // ★ 7b (#1222): a count + a flag
            }
        }

        private static void handleAppData(Address sender_address, byte[] app_data_raw, Address? group_sender_address)
        {
            if (group_sender_address == null)
            {
                group_sender_address = sender_address;
            }
            // TODO use channels and drop AppDataMessage
            AppDataMessage app_data = new AppDataMessage(app_data_raw);
            if (VoIPManager.hasSession(app_data.sessionId))
            {
                VoIPManager.onData(app_data.sessionId, app_data.data);
                return;
            }
            MiniAppPage? app_page = Node.MiniAppManager.getAppPage(group_sender_address, app_data.sessionId);
            if(app_page == null)
            {
                Logging.error("App with session id: {0} does not exist.", Crypto.hashToString(app_data.sessionId));
                return;
            }
            app_page.networkDataReceived(group_sender_address, app_data.data);
        }


        private static void handleAppProtocolData(Address sender_address, byte[] app_data_raw, Address? group_sender_address)
        {
            if (group_sender_address == null)
            {
                group_sender_address = sender_address;
            }
            // TODO use channels and drop AppDataMessage
            AppDataMessage app_data = new AppDataMessage(app_data_raw);
            MiniAppPage? app_page = Node.MiniAppManager.getAppPageByProtocol(group_sender_address, app_data.sessionId);
            if (app_page == null)
            {
                Logging.error("App with protocol id: {0} does not exist.", Crypto.hashToString(app_data.sessionId));
                return;
            }
            string protocol_name = Node.MiniAppManager.getApp(app_page.appId).getProtocolName(app_data.sessionId);
            app_page.networkProtocolDataReceived(group_sender_address, protocol_name, app_data.data);
        }

        private static byte[] sendAppRequest(Friend friend, string app_id, byte[] session_id, byte[] data)
        {
            string app_install_url = Node.MiniAppManager.getAppInstallURL(app_id);
            string app_name = Node.MiniAppManager.getAppName(app_id);
            string app_info = Node.MiniAppManager.getAppInfo(app_id);
            return sendAppRequest(friend, app_id, session_id, data, app_info);
        }

        /* ★★ #574 ① — THE PHANTOM CALL OVERLAY.
         *
         * Damir: tap a MISSED-call notification after a cold boot, and the chat opens
         * with a LIVE call overlay. He "answered" a call the caller had abandoned, and
         * his side ran a one-sided 10-second call.
         *
         * ★ THE MECHANISM, read out of the source:
         *   · This handler took the message ID and never its TIMESTAMP.
         *   · `VoIPManager.onReceivedCall` then arms the #265 ring budget from
         *     `Clock.getTimestamp()` — the moment the request is HANDLED, not the
         *     moment it was SENT. So the 45 seconds start again for a request that has
         *     been sitting in the offline queue.
         *   · A cold boot drains that queue. The stale appRequest is handled exactly
         *     like a fresh one: a live session is created and the call surface is
         *     presented for a call that ended minutes ago. Accepting it opens a session
         *     nobody is on.
         *   · `friend.hasMessage(0, sessionId)` is NOT an age gate. It only suppresses a
         *     duplicate of a request whose voiceCall record is already stored — and that
         *     record is exactly what a process killed during the ring can be missing.
         *
         * ⚠ FAIL OPEN. `timestamp` is 0 when a peer does not set it, and a real call
         * must never be suppressed because a field was absent. Only a request that
         * CARRIES a send time and is provably older than the caller's own ring budget
         * is treated as already over. */
        private static void handleAppRequest(byte[] messageId, Address sender_address, Address recipient_address, byte[] app_data_raw, long sentTimestamp = 0)
        {
            MiniAppManager am = Node.MiniAppManager;

            Friend? friend = FriendList.getFriend(sender_address);
            if (friend == null)
            {
                Logging.error("Received app request from an unknown contact.");
                return;
            }

            if (!IxianHandler.getWalletStorage().isMyAddress(recipient_address))
            {
                return;
            }

            // TODO use channels and drop AppDataMessage
            AppDataMessage app_data = new AppDataMessage(app_data_raw);
            
            if(app_data.sessionId == null)
            {
                Logging.error("App session id is null.");
                return;
            }

            MiniAppPage app_page = am.getAppPage(sender_address, app_data.sessionId);
            if (app_page != null)
            {
                Logging.error("App with session id: {0} already exists.", Crypto.hashToString(app_data.sessionId));
                return;
            }

            if (string.IsNullOrEmpty(app_data.appId))
            {
                Logging.error("App with session id: {0} has no provided app id.", Crypto.hashToString(app_data.sessionId));
                return;
            }

            string[] appid_data = app_data.appId.Split("||");
            string app_id = appid_data[0];
            string? app_install_url = appid_data.Length > 1 ? appid_data[1] : null;


            app_page = am.getAppPage(sender_address, app_id);
            if (app_page != null)
            {
                // TODO, maybe kill the old session and restart instead
                Logging.warn("App with sender: {0} already exists, updating session id.", sender_address.ToString());
                app_page.sessionId = app_data.sessionId;
                return;
            }
            
            Address[] user_addresses = new Address[] { sender_address };
            MainThread.BeginInvokeOnMainThread(() =>
            {
                MiniApp app = am.getApp(app_id);
                if (app == null)
                {
                    if (app_id == "spixi.voip")
                    {
                        if (!friend.hasMessage(0, app_data.sessionId))
                        {
                            long age = sentTimestamp > 0 ? Clock.getNetworkTimestamp() - sentTimestamp : 0;
                            /* ★ review MAJOR-2: the gate carries a MARGIN. The two clocks
                             * being compared are not guaranteed to agree — the sender stamps
                             * network time and `Clock.networkTimeDifference` is 0 until a
                             * time-synced client connects, which on a cold boot is exactly
                             * when this runs. A receiver whose clock is fast would otherwise
                             * refuse a call that is ringing right now. */
                            if (age > VoIPManager.RING_TIMEOUT_SECONDS + VoIPManager.STALE_CALL_MARGIN_SECONDS)
                            {
                                /* #574 ①: the caller stopped ringing before this arrived.
                                 * Do NOT ring and do NOT create a session — record it as
                                 * the missed call it already is, so the chat and the list
                                 * tell the truth and nothing offers to answer it.
                                 * The pair (voiceCall then voiceCallEnd with an EMPTY body)
                                 * is the shape both surfaces already read as "Missed call".
                                 * No reject is sent: the caller's own timeout has fired, and
                                 * a reject after that would only race their next call. */
                                Logging.info("#574: a voip request arrived {0}s after it was sent (gate {1}s) — recording a missed call instead of ringing.", age, VoIPManager.RING_TIMEOUT_SECONDS + VoIPManager.STALE_CALL_MARGIN_SECONDS);
                                // ⚠ fire_local_notification AND alert are both FALSE: the
                                // caller's own missed-call push already told the user, and a
                                // second "Incoming call" buzz for a call that is over is the
                                // phantom wearing a different coat.
                                var stale = Node.addMessageWithType(app_data.sessionId, FriendMessageType.voiceCall, sender_address, 0, "", false, null, sentTimestamp, false, false);
                                if (stale != null)
                                {
                                    stale.type = FriendMessageType.voiceCallEnd;
                                    /* review MAJOR-1's lesson, applied here too: the chats
                                     * row reads a DEEP COPY of the last message
                                     * (Ixian-Core Friend.cs setLastMessage), so the re-type
                                     * has to be pushed into metaData or the row shows
                                     * "Voice call" for a call that was missed. */
                                    var staleMeta = friend.metaData;
                                    if (staleMeta.lastMessage != null && stale.id != null
                                        && staleMeta.lastMessage.id != null && staleMeta.lastMessage.id.SequenceEqual(stale.id))
                                    {
                                        staleMeta.setLastMessage(stale, 0);
                                        friend.saveMetaData();
                                    }
                                    IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, 0); SThreads.noticed(friend, 0);
                                    /* ★★ #1148 (3): the voiceCall insert above no longer counts (UnreadRule.countsAsUnread) — this
                                     * call is MISSED by construction (never rang, never answered, never declined here), so it
                                     * counts now, through the same rule as VoIPManager.endVoIPSession. */
                                    if (UnreadRule.missedCallCounts(false, false, false, UIHelpers.isMessageSeenNow(friend, 0)))
                                    {
                                        SThreads.count(friend, 0);
                                        friend.saveMetaData();
                                        UIHelpers.shouldRefreshContacts = true;
                                    }
                                }
                                /* ★ review MINOR-6: TELL THE USER. The missed-call row this
                                 * would normally rely on is posted by endVoIPSession — which
                                 * by construction never ran, because nothing rang. A call
                                 * that arrived entirely while the app was down would leave
                                 * no notification at all, and a wrongly-gated live call
                                 * would vanish in silence. Post it directly instead, with
                                 * the missed-call copy and no alert. */
                                try
                                {
                                    /* ★ round-2 MAJOR-3: THROUGH THE GATE. showLocalNotification is the
                                     * raw poster and applies no policy — every other notify site asks
                                     * SNotificationPrefs.shouldNotify first, which folds in the global
                                     * master switch and the per-contact mute. Posting straight would put
                                     * a row up for a chat the user muted, on the one path where the
                                     * gated push above was deliberately suppressed.
                                     * ★ round-2 MINOR-5: and never over a LIVE call. This id is the one
                                     * the ringing "Incoming call" row uses, so a stale request draining
                                     * beside a real call from the same contact would replace it. */
                                    if (SPIXI.Meta.SNotificationPrefs.shouldNotify(friend)
                                        && !VoIPManager.isInitiated())
                                    {
                                        SPushService.showLocalNotification(
                                            SPIXI.Meta.SNotificationPrefs.notificationIdFor(friend.walletAddress, true),
                                            "Spixi",
                                            SpixiLocalization._SL("notification-missed-call") ?? "Missed call",
                                            friend.walletAddress.ToString(),
                                            false,      // silent: nothing rang, so nothing needs correcting
                                            SChatPrefs.unreadTotalForBadge(),   // CH4: mute-aware
                                            "call");
                                    }
                                }
                                catch (Exception nex)
                                {
                                    Logging.warn("#574: could not post the missed-call row: " + nex.GetType().Name);
                                }
                                UIHelpers.refreshAppRequests = true;
                                return;
                            }
                            /* ★★ round-2 MAJOR-4: BELOW the gate the budget is still SHORTENED.
                             * A hard gate at 165 s left every age under it ringing for a fresh
                             * 45 s — including the 90-second-old request in the reported repro.
                             * `burned` is the age we can attribute to real delay rather than to
                             * clock skew, so onReceivedCall backdates the budget by it: with a
                             * skewed clock burned is 0 and the behaviour is exactly as before,
                             * and a genuinely late request rings only for what the caller has
                             * left and then falls into the missed-call shape by itself. */
                            long burned = age > VoIPManager.STALE_CALL_MARGIN_SECONDS
                                ? age - VoIPManager.STALE_CALL_MARGIN_SECONDS
                                : 0;
                            if (VoIPManager.onReceivedCall(friend, app_data.sessionId, app_data.data, burned))
                            {
                                Node.addMessageWithType(app_data.sessionId, FriendMessageType.voiceCall, sender_address, 0, "");
                            }
                            UIHelpers.refreshAppRequests = true;
                        }
                        return;
                    }else
                    {
                        // app doesn't exist
                        Logging.error("App with id {0} is not installed.", app_id);
                    }
                }
                /* ★★ HANDOVER SWEEP F2 / B-2 — THE PEER'S INVITE STRING IS GATED HERE.
                 * This is where peer bytes become the stored message that
                 * SingleChatPage.loadMessages later splits into `id||url||name||icon`, and
                 * the icon field becomes an <img src> in the chat document. A hostile peer
                 * composes this string itself, so MiniAppManager.getAppInfo cannot
                 * constrain it — this line is the trust boundary.
                 * sanitizeAppInvite rewrites the icon field to the parser's canonical form
                 * of an absolute https URL, or to empty, and preserves every other segment
                 * exactly. It closes the gate that "http:/host/x.gif" stepped over: the
                 * shell's remote test and the receiver's admission test can no longer
                 * disagree about the same string. */
                Node.addMessageWithType(messageId, FriendMessageType.appSession, sender_address, 0, MiniAppManager.sanitizeAppInvite(app_data.appId));

            });
        }

        private static void handleAppRequestAccept(Address sender_address, byte[] app_data_raw, Address? group_sender_address)
        {
            if (group_sender_address == null)
            {
                group_sender_address = sender_address;
            }
            // TODO use channels and drop AppDataMessage
            AppDataMessage app_data = new AppDataMessage(app_data_raw);

            if (VoIPManager.hasSession(app_data.sessionId))
            {
                VoIPManager.onAcceptedCall(app_data.sessionId, app_data.data);
                UIHelpers.refreshAppRequests = true;
                return;
            }

            /* ★ F5-1 (#554, r2 shape per loop A-2) — the session-check RACE, accept leg.
             * handleAppRequest creates the VoIP session on a DEFERRED main-thread block
             * (the spixi.voip branch above), but this check ran on the stream thread. A
             * fetched batch delivers the call and its follow-up back-to-back, so this
             * check could run BEFORE the session existed and the event was lost. The main
             * thread runs queued blocks in order, so a re-check queued here runs AFTER
             * the pending session creation. The live-call path above is unchanged.
             * ⚠ r2 (A-2): the deferral carries ONLY the VoIP re-check. The main-thread
             * hop exists to ORDER the check behind the pending creation; the handling
             * itself hops back off the UI thread (the VoIP handlers all re-guard on
             * hasSession internally). The MINI-APP fall-through below stays on the
             * CALLING thread — its page handlers self-dispatch, and a second queue hop
             * could deliver onNetworkData before onRequestAccept. In the rare racing
             * case the fall-through logs one stale "App session does not exist." line
             * before the deferred block resolves the call — pre-existing shape. */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (!VoIPManager.hasSession(app_data.sessionId))
                {
                    return;   // no racing creation — the synchronous app path already ran
                }
                Logging.info("[NOTIFDIAG] app accept re-check found the VoIP session on the main thread (F5-1 race)");
                Task.Run(() =>
                {
                    // r3 (verdict R-4): receiveData's catch-all no longer covers this hop — fence it
                    try
                    {
                        VoIPManager.onAcceptedCall(app_data.sessionId, app_data.data);
                        UIHelpers.refreshAppRequests = true;
                    }
                    catch (Exception ex)
                    {
                        Logging.error("Deferred VoIP accept failed: " + ex.GetType().Name);
                    }
                });
            });

            MiniAppPage? page = Node.MiniAppManager.getAppPage(group_sender_address, app_data.sessionId);
            if (page == null)
            {
                Logging.info("App session does not exist.");
                return;
            }

            page.accepted = true;

            page.appRequestAcceptReceived(group_sender_address, app_data.data);

            UIHelpers.refreshAppRequests = true;
        }

        public static void handleAppRequestReject(Address sender_address, byte[] app_data_raw, Address? group_sender_address)
        {
            if (group_sender_address == null)
            {
                group_sender_address = sender_address;
            }
            // TODO use channels and drop AppDataMessage
            AppDataMessage app_data = new AppDataMessage(app_data_raw);
            byte[] session_id = app_data.sessionId;

            if (VoIPManager.hasSession(session_id))
            {
                VoIPManager.onRejectedCall(session_id);
                UIHelpers.refreshAppRequests = true;
                return;
            }

            /* ★ F5-1 (#554, r2 per loop A-2) — the session-check RACE, reject leg. Same
             * shape as the accept leg: the main-thread hop ORDERS the re-check behind the
             * pending creation; the handling hops back off the UI thread; the mini-app
             * fall-through stays on the calling thread. See handleAppRequestAccept. */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (!VoIPManager.hasSession(session_id))
                {
                    return;
                }
                Logging.info("[NOTIFDIAG] app reject re-check found the VoIP session on the main thread (F5-1 race)");
                Task.Run(() =>
                {
                    try
                    {
                        VoIPManager.onRejectedCall(session_id);
                        UIHelpers.refreshAppRequests = true;
                    }
                    catch (Exception ex)
                    {
                        Logging.error("Deferred VoIP reject failed: " + ex.GetType().Name);   // R-4
                    }
                });
            });

            markDeclinedByPeer(sender_address, session_id);   // ★ S8 (#1233): the card reads "Declined" (stored + pushed), page or not

            MiniAppPage page = Node.MiniAppManager.getAppPage(group_sender_address, session_id);
            if (page == null)
            {
                Logging.info("App session does not exist.");
                return;
            }

            page.appRequestRejectReceived(group_sender_address, app_data.data);

            UIHelpers.refreshAppRequests = true;
        }

        /* ★ S8 (#1233) — THE INVITER'S SIDE OF A DECLINE. The peer's appRequestReject names only the session id; the row is
         * my NEWEST own appSession invite in that 1:1 chat whose app id derives that session (MiniAppPage.sessionIdFor —
         * Spixi's session id is the app id's hash). It is stored as declined (SAppDeclines, keyed by the row) and, when the
         * chat is open, re-pushed with app_state "Declined" (SingleChatPage.refreshAppRow, main thread). A 1:1 only: in a
         * group one member's no is not the room's answer (and this device sends no group reject either). A call (VoIP)
         * returned above. Never throws; the log names nothing. */
        private static void markDeclinedByPeer(Address sender_address, byte[]? session_id)
        {
            try
            {
                if (session_id == null)
                {
                    return;
                }
                Friend? friend = FriendList.getFriend(sender_address);
                if (friend == null || friend.type != FriendType.Normal || friend.bot)
                {
                    return;
                }
                FriendMessage? row = null;
                var rows = friend.getMessages(0);
                if (rows != null)
                {
                    lock (rows)
                    {
                        // ★ #46 r1 (C-MAJOR-3): the row predicate is the pure AppInviteRules.isMyInviteForSession (csh)
                        row = rows.FindLast(m => m.id != null && AppInviteRules.isMyInviteForSession(m.type, m.localSender,
                            m.type == FriendMessageType.appSession && AppInviteRules.appIdOf(m.message).Length > 0 ? MiniAppPage.sessionIdFor(AppInviteRules.appIdOf(m.message)) : null,
                            session_id));
                    }
                }
                if (row == null)
                {
                    Logging.info("app reject: no own invite row for that session");
                    return;
                }
                if (SAppDeclines.add(friend.walletAddress.ToString(), Crypto.hashToString(row.id)))
                {
                    FriendMessage declined = row;
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        try
                        {
                            Utils.getChatPage(friend)?.refreshAppRow(declined, 0);
                        }
                        catch (Exception e)
                        {
                            Logging.warn("app reject: the card re-push failed (" + e.GetType().Name + ")");
                        }
                    });
                }
            }
            catch (Exception e)
            {
                Logging.warn("app reject: the declined mark failed (" + e.GetType().Name + ")");
            }
        }

        public static void handleAppEndSession(Address sender_address, byte[] app_data_raw, Address? group_sender_address)
        {
            if (group_sender_address == null)
            {
                group_sender_address = sender_address;
            }
            // TODO use channels and drop SpixiAppData
            AppDataMessage app_data = new AppDataMessage(app_data_raw);
            byte[] session_id = app_data.sessionId;

            if (VoIPManager.hasSession(session_id))
            {
                VoIPManager.onHangupCall(session_id);
                UIHelpers.refreshAppRequests = true;
                return;
            }

            /* ★ F5-1 (#554, r2 per loop A-2) — the session-check RACE, end leg: HALF of
             * the missed-call eater (the other half was the dead predicate in
             * endVoIPSession — loop A-1, VoIPManager.cs:212). The offline fetch delivers
             * a missed call as voiceCall + voiceCallEnd back-to-back on the fetch thread.
             * The voiceCall leg queues its session creation for the main thread
             * (handleAppRequest); this check ran on the fetch thread and found NO session
             * yet → onHangupCall never ran → endVoIPSession never ran → no missed-call
             * row, and the ring ran to timeout. The main-thread hop ORDERS the re-check
             * behind the pending creation; the handling hops back off the UI thread
             * (onHangupCall re-guards on hasSession); the mini-app fall-through stays on
             * the calling thread (A-2). A repro that still loses the row logs the line
             * below plus "endVoIPSession: could not update the call notification". */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (!VoIPManager.hasSession(session_id))
                {
                    return;
                }
                Logging.info("[NOTIFDIAG] app end-session re-check found the VoIP session on the main thread (F5-1 race)");
                Task.Run(() =>
                {
                    try
                    {
                        VoIPManager.onHangupCall(session_id);
                        UIHelpers.refreshAppRequests = true;
                    }
                    catch (Exception ex)
                    {
                        Logging.error("Deferred VoIP hangup failed: " + ex.GetType().Name);   // R-4
                    }
                });
            });

            MiniAppPage? page = Node.MiniAppManager.getAppPage(group_sender_address, session_id);
            if (page == null)
            {
                Logging.info("App session does not exist.");
                return;
            }

            page.appEndSessionReceived(group_sender_address, app_data.data);
            UIHelpers.refreshAppRequests = true;
        }

        /* ★ ROUND 2 (review-cs MINOR-9) — THE KICK AND BAN ROWS NO LONGER USE A LITERAL 0.
         *
         * This method runs for a BOT only (the guard below). A bot room opens on
         * `botInfo.defaultChannel`: `SingleChatPage.xaml.cs:784-786` assigns
         * `selectedChannel = friend.metaData.botInfo.defaultChannel` when the room has
         * channels, and `:1033` stores with `selectedChannel`. So in a room whose default
         * channel is not 0, both rows landed on a channel the user never looks at and were
         * never rendered. Pre-existing, not introduced by this batch, and it is the same
         * hardcoded-zero family the batch swept in receiveData.
         *
         * The room's DEFAULT channel is the target, not the wire channel: a kick or a ban
         * is a room-level event, and the default channel is the one the page opens on. The
         * wire channel stays as the fallback when the room carries no BotInfo, which is
         * the literal 0 of today in every room that has none.
         * ⚠ SCOPE: kick and ban stay bot-room only. This changes where the row is stored,
         * nothing else. */
        public static void onBotAction(byte[] action_data, Friend bot, int channel_id)
        {
            if(!bot.bot)
            {
                Logging.warn("Received onBotAction for a non-bot");
                return;
            }
            int channel = bot.metaData?.botInfo?.defaultChannel ?? channel_id;
            SpixiBotAction sba = new SpixiBotAction(action_data);
            switch (sba.action)
            {
                case SpixiBotActionCode.kickUser:
                    Node.addMessageWithType(null, FriendMessageType.kicked, bot.walletAddress, channel, SpixiLocalization._SL("chat-kicked"), true);
                    break;

                case SpixiBotActionCode.banUser:
                    Node.addMessageWithType(null, FriendMessageType.banned, bot.walletAddress, channel, SpixiLocalization._SL("chat-banned"), true);
                    break;
            }
        }

        /* ★ F3: read a payload as text without a crash. A malformed packet makes the
         * SpixiMessage constructor throw, and `data` is then null. `Encoding.UTF8.GetString`
         * answers a null with an ArgumentNullException, on the NETWORK thread. The outer
         * catch logs it and the whole message is lost, including the parts that were good.
         * An empty string is the honest answer: the caller stores or ignores an empty
         * message, and nothing else in receiveData is skipped. */
        private static string safeString(byte[]? data)
        {
            if (data == null || data.Length == 0)
            {
                return "";
            }
            try
            {
                return Encoding.UTF8.GetString(data);
            }
            catch (Exception ex)
            {
                Logging.warn("safeString: " + ex.GetType().Name);
                return "";
            }
        }

        /* ★ ONE HOME for the channel resolution. SpixiPendingMessageProcessor needs the
         * same answer for a group copy, so it calls this wrapper instead of copying the
         * walk. The body below stays private; this only widens the reach. */
        internal static int resolveChannelForMessage(Friend friend, byte[] msgId, int fallback)
        {
            return resolveMessageChannel(friend, msgId, fallback);
        }

        /* ★★★ ISSUE 1 ①: find the channel a message id actually lives on.
         *
         * A receipt carries the channel the SENDER used, and a bot room stores its
         * messages under `botInfo.defaultChannel` — so the two can disagree and the
         * straight lookup returns null, which used to mean no UI push at all and a clock
         * that only cleared on a reload. Tries the room's default first (the common case,
         * one lookup), then the known channel list. Returns the original on no match, so
         * the caller behaves exactly as before rather than acting on a guess. */
        /* ⚠ (Session H review, B MINOR-8): coverage is CONDITIONAL on room metadata. A bot
         * room whose BotInfo/channel list has not arrived yet resolves to the fallback
         * unchanged — for onMessageExpired that fallback is Core's hardcoded 0, so the
         * expiry writes nowhere and the bubble keeps its clock (no heal exists for
         * errorSending). Common case covered; do not read this as "always finds it". */
        private static int resolveMessageChannel(Friend friend, byte[] msgId, int fallback)
        {
            if (friend == null || msgId == null)
            {
                return fallback;
            }
            try
            {
                int preferred = friend.metaData?.botInfo?.defaultChannel ?? 0;
                if (preferred != fallback && friend.getMessage(preferred, msgId) != null)
                {
                    return preferred;
                }
                var known = friend.channels?.channels;
                if (known != null)
                {
                    List<BotChannel> snapshot;
                    lock (known)
                    {
                        snapshot = new List<BotChannel>(known.Values);
                    }
                    foreach (var c in snapshot)
                    {
                        if (c == null || c.index == fallback || c.index == preferred)
                        {
                            continue;
                        }
                        if (friend.getMessage(c.index, msgId) != null)
                        {
                            return c.index;
                        }
                    }
                }
            }
            catch (Exception ex)
            {
                Logging.warn("resolveMessageChannel: " + ex.GetType().Name);
            }
            return SThreads.holding(friend, msgId, fallback);
        }
    }
}