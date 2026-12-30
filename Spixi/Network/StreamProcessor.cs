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
using System.Threading.Tasks;   // Task.Run: a call message found on the main thread is handled off it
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
                // The name comes from the other side: made a plain file name that is safe on every system, before it is stored or shown
                transfer.fileName = PhotoRules.SafeFileName(transfer.fileName);

                string message_data = string.Format("{0}:{1}:{2}", transfer.uid, transfer.fileName, transfer.fileSize);
                string album = transfer.groupId.Length > 0 ? PhotoRules.groupArg(transfer.groupId, transfer.groupIndex, transfer.groupCount, transfer.captionId) : "";
                FriendMessage fm = SPhotoGroups.staged(sender.ToString(), Crypto.hashToString(message_id), album,
                    () => Node.addMessageWithType(message_id, FriendMessageType.fileHeader, sender, data.channel, message_data, false, group_sender_address), out bool drawnWithAlbum);
                if (P1Perf.enabled)   // developer builds only
                {
                    P1Perf.line("filehdr rx stored=" + (fm != null ? "1" : "0") + " ch=" + data.channel);   // a flag and the channel number only
                }
                if (fm != null)
                {
                    // TODO this can probably be removed now
                    fm.transferId = transfer.uid;
                    fm.filePath = transfer.fileName;
                    fm.fileSize = transfer.fileSize;
                    IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, transfer.channel);
                    // Settings, "Download photos automatically": off by default, and then this returns at once. Only for an
                    // INCOMING row; SingleChatPage decides and accepts, on the path of a tap.
                    if (!fm.localSender)
                    {
                        SingleChatPage.maybeAutoDownload(friend, fm, data.channel);
                    }
                }
                /* The small PREVIEW that an offer can carry: only for an INCOMING row that Core stored, and only when
                 * S11MediaRules.offerPreviewAccept takes it (its size, a JPEG, its pixels). It stays in a cache in memory with a
                 * limit, and the first one of a message wins. An open chat is told on the main thread, and C# encodes the picture
                 * again before the page gets it (SingleChatPage.offerPreviewArrived). Never logged, never stored on disk. */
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
                /* After EVERY data packet: the one that completes an incoming transfer has taken it off the running list by now, so
                 * a photo that waits for its automatic download can take the place. Returns at once while nothing waits; the rest
                 * runs on the main thread. */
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
                    var chat_message = friend.getMessages(ft.channel)?.Find(x => x.localSender && x.transferId == uid);   // MY outgoing row only
                    if (chat_message != null)
                    {
                        friend.addReaction(sender, new ReactionMessage(chat_message.id, "fileReceived:"), ft.channel);
                        // The page builds the detail of a long press from the reactions that it was sent: send them again, so that
                        // an open chat shows the download at once, as it does "delivered" and "read" (msgReceived below).
                        UIHelpers.updateReactions(friend, ft.channel, chat_message.id);
                        UIHelpers.flagChatsUnlessHomeLive();   // with the home page on top updateReactions pushed the row; else this asks for a refresh of the whole list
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

        private const int REQUEST_PEEK_MAX_BYTES = 16384;

        /// <summary>
        /// True = a contact request from an address that the user DECLINED (SRequestIgnore): it is dropped before Core sees it,
        /// because Core would add the address as a new contact again. In doubt the answer is false and the message goes to
        /// Core: this filter must never be the reason that a real message is lost. No address in the log line. Never throws.
        /// </summary>
        private static bool isIgnoredRequest(byte[] bytes)
        {
            try
            {
                if (bytes == null || !SRequestIgnore.any())
                {
                    return false;
                }
                // Only a small message is parsed here and again in Core: a contact request is small, a file packet is not.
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
            // The probe of the push server's messages (developer builds only); such a message has no endpoint.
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
                PushFetchProbe.noteCode(p1Cls, (int)rdr.spixiMessage.type);   // the type of a message that came again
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
                    PresenceDisplay.noteHeard(friend, message.timestamp);   // a message is a sign of the contact, at the time when it was MADE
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

            /* `channel` below is the one that the SENDER used (0 when the message names none). The remote delete, the reactions and
             * the marks "delivered" and "read" start from it to find the stored message. Never put a fixed 0 there: a bot room can
             * have several channels. A message with no payload ends here: the switch below reads its type. */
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
                            /* The answer to MY payment request: "<id of the request>:<txid>" when it is paid, the id alone when it is
                             * declined. It is stored also while the chat is not open; only the push to the page needs an open page.
                             * Nothing is signed or sent here. */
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

                            /* Only MY OWN request that has no answer yet may change: a requestFunds row, sent by me, with no ":" at the
                             * start of its text (":<txid>" = paid, "::" = declined). Keep all the tests: the id comes from the other
                             * side. A request is a 1:1 message, so it is on channel 0. */
                            FriendMessage? msg = friend.getMessages(0)?.Find(x => x.id != null && x.id.SequenceEqual(msg_id)
                                && x.type == FriendMessageType.requestFunds && x.localSender
                                && x.message != null && !x.message.StartsWith(":"));

                            // Read the txid BEFORE anything is stored or pushed: each later drawing of the row parses the stored text
                            // again (Transaction.txIdLegacyToV8), and that throws on a text that is no txid.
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
                                // no such request: nothing changes, not the store and not the card on the page
                                Logging.warn("requestFundsResponse: no local unanswered request for this id.");
                                break;
                            }
                            // The guard keeps the answer until it is on disk (ArrivalGuard.cs)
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
                            // with the time when it was SENT: see handleAppRequest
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
                        // With the typing indicators switched off, the typing of others is not shown either.
                        // group_sender_address is null for a 1:1 chat; Core passes on no typing of a room.
                        if (PrivacyRules.showsTyping(SPrivacyPrefs.typingIndicators))
                        {
                            if (!SAgentWork.speaks(friend)) handleFriendIsTyping(friend, group_sender_address);
                        }
                        break;

                    case SpixiMessageCode.avatar: SAvatarHeal.answered(friend, group_sender_address);
                        /* The picture of a private GROUP comes from its OWNER only (GroupAvatarRule). For a message to a group,
                         * sender_address is the group, and group_sender_address is who sent the picture: the owner or a member. This test
                         * stays in front of FriendList.setAvatar. */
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
                            // An open chat shows the picture in its header: push it again. This is the 1:1 chat; the group is below. The
                            // picture of a member is not the header.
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
                                // the same for the picture of a private group (it is from the owner: see above)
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
                            /* Each open room that shows this member gets the new picture too (SingleChatPage.refreshMemberAvatar).
                             * memberAddress is the address under which Core stored it (FriendList.setAvatar): the member of a bot room,
                             * else sender_address (the contact, or the group). The pages are read on the main thread. No address in the log. */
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
                        // no data = an empty text: see safeString
                        Node.addMessageWithType(message.id, FriendMessageType.requestFunds, sender_address, 0, safeString(spixi_message.data));
                        break;

                    case SpixiMessageCode.sentFunds:
                        CoreProtocolMessage.broadcastGetTransaction(spixi_message.data, 0, endpoint);
                        Node.addMessageWithType(message.id, FriendMessageType.sentFunds, sender_address, 0, Transaction.getTxIdString(spixi_message.data));
                        break;

                    case SpixiMessageCode.chat:
                        /* The page knows this device's own system lines by their id alone, and such an id is reserved
                         * (SystemLineRules): a message from another device that has one is dropped before Core stores it. No receipt: it
                         * would name that id, and the sender can have a system line of its own with it. */
                        if (SystemLineRules.isReservedId(message.id))
                        {
                            Logging.warn("chat: a message with a reserved one-byte id was dropped");
                            return null;
                        }
                        // no data = an empty text: see safeString
                        Node.addMessageWithType(message.id, FriendMessageType.standard, sender_address, spixi_message.channel, safeString(spixi_message.data), false, group_sender_address, message.timestamp, fireLocalNotification, alert, 0);
                        if (friend != null && !friend.bot)
                        {
                            // The receipt names the channel under which the message is stored: the sender finds its own copy by id
                            // AND channel.
                            sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                        }
                        break;

                    case SpixiMessageCode.chatStream:
                        {
                            var csm = new ChatStreamMessage(spixi_message.data);
                            // As in the chat case. At ANY sequence, in a bot room too.
                            if (SystemLineRules.isReservedId(csm.MessageId))
                            {
                                Logging.warn("chatStream: a message with a reserved one-byte id was dropped");
                                return null;
                            }
                            /* An edit (not IsStream, sequence above 0) or a later part of a stream (IsStream) in a 1:1 chat or a private
                             * group: it may only change a TEXT row that Core holds in memory now (Friend.getMessage), never a system
                             * line. Else it is dropped here and the sender gets its receipt; a part of a stream with an unknown id is
                             * left to Core. Keep this in front of Node.addMessageWithType. */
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
                            /* There too, a voice message is never edited and no text row becomes one. An edit is dropped when the row or the
                             * new text has the form of a voice text; a part of a stream when the row, or the row and the part together,
                             * has it. The length test stands first: no text over MaxTextChars is put together. Receipt, no log line. */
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
                            // An edit keeps the time of its message: Core writes the time that it gets here onto the row, and
                            // `message.timestamp` is the time of the edit.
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
                                            // the receipt names the channel of the stored message, as in the chat case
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
                                // the receipt names the channel of the stored message, as in the chat case
                                sendReceivedConfirmation(friend, message.id, spixi_message.channel);
                            }
                        }
                        break;

                    case SpixiMessageCode.msgReceived:
                    case SpixiMessageCode.msgRead:
                        {
                            /* "Delivered" or "read" for a message of mine. The receipt can name another channel than the one that keeps the
                             * message, so look by the id when that channel does not have it. Then push the row AND its reactions: in a
                             * group each receipt is a reaction, and the page counts them for the detail of a long press. */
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
                                // the counts for the detail of a long press
                                UIHelpers.updateReactions(friend, ch, fm.id);
                                UIHelpers.flagChatsUnlessHomeLive();   // with the home page on top the row was pushed; else this asks for a refresh of the whole list
                            }
                            else
                            {
                                UIHelpers.shouldRefreshContacts = true;   // nothing was pushed, so the whole list is refreshed
                            }
                        }
                        break;

                    case SpixiMessageCode.msgDelete:
                        {
                            /* The page takes a row away only when the channel is the one that it shows (SingleChatPage.deleteMessage), so
                             * look for the channel by the id. Core has done its delete already (base.receiveData above): it empties the text
                             * and keeps the row. Nothing found: the channel of the delete stays the answer. */
                            int delete_channel = resolveMessageChannel(friend, spixi_message.data, channel);
                            UIHelpers.deleteMessage(friend, delete_channel, spixi_message.data);
                            UIHelpers.shouldRefreshContacts = true;
                        }
                        break;

                    case SpixiMessageCode.msgReaction:
                        var reaction = new ReactionMessage(spixi_message.data); SLastMessage.settle(friend);   // one that comes late is not the last message
                        /* A reaction NEVER counts as unread. A like or a tip on MY message, from someone else, in a chat that the user does
                         * not see now, sets the heart in the chats list (UnreadRule.reactionRaisesDot, SReactionFlags). */
                        try
                        {
                            Address reactorAddr = group_sender_address != null ? group_sender_address : sender_address;
                            FriendMessage? target = friend.getMessage(resolveMessageChannel(friend, reaction.msgId, channel), reaction.msgId);
                            if (UnreadRule.reactionRaisesDot(reaction.reaction, target != null && target.localSender,
                                    reactorAddr != null && IxianHandler.getWalletStorage().isMyAddress(reactorAddr),
                                    UIHelpers.isMessageSeenNow(friend, resolveMessageChannel(friend, reaction.msgId, channel)))
                                && SReactionFlags.set(friend.walletAddress.ToString()))
                            {
                                // Nothing to do here: the push of the row below carries the heart, or the refresh that flagChatsUnlessHomeLive
                                // asks for. The heart must be set BEFORE both.
                            }
                        }
                        catch (Exception rex)
                        {
                            Logging.warn("reaction flag failed: " + rex.GetType().Name);
                        }
                        // The page takes a reaction only for the channel that it shows (SingleChatPage.updateReactions): look for the channel
                        // by the id of the message.
                        UIHelpers.updateReactions(friend, resolveMessageChannel(friend, reaction.msgId, channel), reaction.msgId);
                        // the reaction line of the row in the chats list: a reaction never becomes the last message
                        UIHelpers.updateChatReaction(friend, group_sender_address != null ? group_sender_address : sender_address, reaction.reaction);
                        UIHelpers.flagChatsUnlessHomeLive();   // as for a receipt: the refresh only when the home page is not on top
                        break;

                    case SpixiMessageCode.leaveConfirmed:
                        UIHelpers.shouldRefreshContacts = true;
                        break;

                    case SpixiMessageCode.nick:
                        // [NICK]: a temporary line for the device tests, a nickname message of a contact or of a bot room came in. Core has
                        // stored the name already. A number for the chat and the length; never the name, never the address.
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
                            /* A contact asks which protocols this app speaks (SpixiProtocols.ids). Only an approved 1:1 contact gets the
                             * answer, one in SpixiProtocols.AnswerIntervalMs for each address (claimAnswer). The clock is TickCount64: a
                             * change of the time on the device does not move it. Core has sent the receipt already, if one was asked for. */
                            if (SpixiProtocols.claimAnswer(friend?.walletAddress.ToString(), friend != null,
                                    friend != null && friend.type == FriendType.Normal, friend != null && friend.bot,
                                    friend != null && friend.approved && friend.state == FriendState.Approved, Environment.TickCount64))
                            {
                                CoreStreamProcessor.sendAppProtocols(friend!, SpixiProtocols.ids());
                                P1Perf.line("cap answer sent");   // fixed words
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
                            writeAddedToGroupLine(friend, spixi_message.data, message.timestamp);   // with the time when the createGroup was SENT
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

        /** The owner of a group (the first entry of its roster: BotUsers.getOwner) as raw address bytes; null when the roster
         *  gives no answer (getOwner throws on an empty one). */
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

        /* The line "<name> added you to this group", in a group that Core has just joined and ONLY while it holds no message.
         * The group address is made as Core makes it (GroupChat.DeriveGroupAddress), from the address of the sender: the sender
         * IS the owner. The name is the nickname of the contact on this device; with none, the line has no name. The fixed id
         * (UnreadRule.AddedToGroupLineId): no unread count. The last two `false`: no notification, no alert. The line has the time
         * when the message was SENT: with the time of its arrival it could stand below the first messages of the group. */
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
                // the text comes from GroupAvatarRule; no name and no address in the log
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
            // "typing…" changes ONE row of the chats list: push that row at the start and at the end, not the whole list
            // (UIHelpers.refreshChatRowLive).
            friend.isTyping = true;
            UIHelpers.refreshChatRowLive(friend);

            // ONE timer for each peer: a new sign starts it again, and a late callback of an older timer changes nothing. Its body runs
            // in a try, because an exception that leaves a Timer callback ends the process (AuditRules.KeyedTimers).
            string typingKey;
            try { typingKey = friend.walletAddress.ToString(); } catch (Exception) { return; }
            typingTimers.restart(typingKey, 5000, () =>
            {
                friend.isTyping = false;
                UIHelpers.refreshChatRowLive(friend);
            });
            Utils.getChatPage(friend)?.showTyping(typist);
        }

        // The key is the TEXT of the address: two Address objects of the same peer are not equal as keys. Fixed words in the log.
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
            if (P1Perf.enabled)   // developer builds only
            {
                P1Perf.line("cap answer rx n=" + (data.protocolIds?.Count ?? 0) + " voice=" + (SpixiProtocols.supports(data.protocolIds, SpixiProtocols.VoiceId) ? "1" : "0"));   // a count and a flag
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

        /* sentTimestamp = when the other side SENT the request; 0 = it does not say. A request can wait on the push server and
         * arrive long after that: a call that is older than the time for which the caller lets it ring, plus a margin, is stored
         * as a missed call and does not ring. With 0 it rings: a real call must never be kept back because a field is empty.
         * friend.hasMessage(0, sessionId) finds only a request that is stored already; it says nothing about the age. */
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
                            // The two clocks need not agree: the sender stamps network time, and Clock.networkTimeDifference is 0 here
                            // until a client that knows the time is connected, which is late after a cold start. So the test has a margin.
                            if (age > VoIPManager.RING_TIMEOUT_SECONDS + VoIPManager.STALE_CALL_MARGIN_SECONDS)
                            {
                                /* The caller has stopped ringing. Do NOT ring and make no session: store the missed call. A voiceCall
                                 * that becomes a voiceCallEnd with an EMPTY text is what the chat and the chats list show as "Missed
                                 * call". No reject is sent: the caller has ended by its own time limit, and a reject could only meet its
                                 * next call. */
                                Logging.info("#574: a voip request arrived {0}s after it was sent (gate {1}s) — recording a missed call instead of ringing.", age, VoIPManager.RING_TIMEOUT_SECONDS + VoIPManager.STALE_CALL_MARGIN_SECONDS);
                                // No notification and no alert from this insert (both false): its text would be "Incoming call".
                                var stale = Node.addMessageWithType(app_data.sessionId, FriendMessageType.voiceCall, sender_address, 0, "", false, null, sentTimestamp, false, false);
                                if (stale != null)
                                {
                                    stale.type = FriendMessageType.voiceCallEnd;
                                    // The row in the chats list reads a COPY of the last message (setLastMessage): give the copy the new
                                    // type too.
                                    var staleMeta = friend.metaData;
                                    if (staleMeta.lastMessage != null && stale.id != null
                                        && staleMeta.lastMessage.id != null && staleMeta.lastMessage.id.SequenceEqual(stale.id))
                                    {
                                        staleMeta.setLastMessage(stale, 0);
                                        friend.saveMetaData();
                                    }
                                    IxianHandler.localStorage.requestWriteMessages(friend.walletAddress, 0); SThreads.noticed(friend, 0);
                                    // The insert above did not count (a call counts at its end). This one is missed for certain, so it counts
                                    // now, by the rule that VoIPManager.endVoIPSession uses.
                                    if (UnreadRule.missedCallCounts(false, false, false, UIHelpers.isMessageSeenNow(friend, 0)))
                                    {
                                        SThreads.count(friend, 0);
                                        friend.saveMetaData();
                                        UIHelpers.shouldRefreshContacts = true;
                                    }
                                }
                                // Tell the user: the notification "Missed call" of a call that rang comes from VoIPManager.endVoIPSession,
                                // and that does not run for this one.
                                try
                                {
                                    // showLocalNotification shows what it gets, so ask first: shouldNotify (the main switch, the mute of the
                                    // contact). Never while a call goes on: the id is that of the "Incoming call" of this contact.
                                    if (SPIXI.Meta.SNotificationPrefs.shouldNotify(friend)
                                        && !VoIPManager.isInitiated())
                                    {
                                        SPushService.showLocalNotification(
                                            SPIXI.Meta.SNotificationPrefs.notificationIdFor(friend.walletAddress, true),
                                            "Spixi",
                                            SpixiLocalization._SL("notification-missed-call") ?? "Missed call",
                                            friend.walletAddress.ToString(),
                                            false,   // silent: nothing rang
                                            SChatPrefs.unreadTotalForBadge(),   // muted chats are not in it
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
                            /* Below the limit the call rings. An age up to the margin can be a difference of the clocks: it takes nothing
                             * off. `burned` = the part above the margin: onReceivedCall takes it off the ring time, and when that is over
                             * the call ends as missed by itself. */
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
                /* The invite is TEXT FROM THE OTHER SIDE (`id||url||name||icon`), and the chat page shows the icon field as an image.
                 * This is the place where it becomes a stored message. sanitizeAppInvite writes the icon field as the parser writes
                 * an absolute https URL, or empties it; every other field stays exactly as it is. */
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

            /* No call with this session YET? A call request makes its session in a block on the main thread (handleAppRequest), and
             * this message can come right behind it. So ask again in a block on the main thread: from this thread the blocks are
             * queued in order, and it runs behind that one. Only the question is asked there; the work goes to the pool. The mini
             * app below stays on THIS thread, so that its accept comes before its data. When the second question finds the call,
             * the log also has one line "App session does not exist.". */
            MainThread.BeginInvokeOnMainThread(() =>
            {
                if (!VoIPManager.hasSession(app_data.sessionId))
                {
                    return;   // no call: the mini app path below handles it
                }
                Logging.info("[NOTIFDIAG] app accept re-check found the VoIP session on the main thread (F5-1 race)");
                Task.Run(() =>
                {
                    // the try of `receive` does not reach this task: catch here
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

            // As in handleAppRequestAccept: ask again behind a request that still makes its session on the main thread.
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
                        Logging.error("Deferred VoIP reject failed: " + ex.GetType().Name);
                    }
                });
            });

            markDeclinedByPeer(sender_address, session_id);   // the card of my invite says "Declined", with a page or without one

            MiniAppPage page = Node.MiniAppManager.getAppPage(group_sender_address, session_id);
            if (page == null)
            {
                Logging.info("App session does not exist.");
                return;
            }

            page.appRequestRejectReceived(group_sender_address, app_data.data);

            UIHelpers.refreshAppRequests = true;
        }

        /* The other side declined MY app invite. The message names only the session, and that is made from the app id
         * (MiniAppPage.sessionIdFor): the row is my NEWEST invite whose app id gives this session. It is stored as declined
         * (SAppDeclines), and an open chat gets the row again. Only in a 1:1 chat: in a group the no of one member is not the
         * answer of the room. A call finds no row here. Never throws; the log names nothing. */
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
                        // the test of a row: AppInviteRules.isMyInviteForSession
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

            /* As in handleAppRequestAccept. A call that ended while the app was closed comes from the push server as its request and
             * its end, one right behind the other. The end must find the session of the request: it ends the ringing and makes the
             * missed call. */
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
                        Logging.error("Deferred VoIP hangup failed: " + ex.GetType().Name);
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

        /* Only for a bot room: the lines "kicked" and "banned". They are stored on the DEFAULT channel of the room, the one that its
         * page opens on, because the event is about the whole room. With no BotInfo yet: the channel of the message. */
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

        /* The data of a message as text. `data` is null when the message has none and when its packet could not be read (Core's
         * SpixiMessage). Null gives an empty text here, so that the rest of the message is still handled. */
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

        /* The same answer for SpixiPendingMessageProcessor. */
        internal static int resolveChannelForMessage(Friend friend, byte[] msgId, int fallback)
        {
            return resolveMessageChannel(friend, msgId, fallback);
        }

        /* The channel that holds a message, by its id. A receipt names the channel that the SENDER used, and a bot room can have
         * several, so the two can differ. The order: the default channel of the room, its other known channels, the threads of a
         * 1:1 chat. Nothing found: `fallback`, never a guess. A room whose BotInfo and channels are not here yet also gives
         * `fallback`: the answer does not say that the message is there. */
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