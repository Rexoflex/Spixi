using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;

namespace SPIXI
{
    class FileTransfer
    {
        public string uid = null;
        public string fileName = null;
        public ulong fileSize = 0;
        public byte[] preview = null;       // Additional preview data
        public Address sender = null;        // Additional sender address field
        public Address? groupAddress = null;
        public int packetSize = Config.packetDataSize;

        public bool incoming = false;       // Incoming or outgoing flag
        public bool completed = false;

        public string filePath = "";
        public Stream fileStream = null;    

        public long lastTimeStamp = 0;      // Last activity timestamp in seconds
        public ulong lastPacket = 0;        // Last processed packet number

        public int channel = 0;

        /* ★ S9 (#1244, CONTRACT §1d — 🟡 wire, BE ask): THE PHOTO-GROUP TRAILER. One pick = one group: the sender tags each
         * file of the pick with the same group id, its index, the count and the caption message's id. Written AFTER
         * `channel` and only for a file of a group (a plain file's header is byte-for-byte the old one). An OLD reader
         * (0e85a4b8 FileTransfer(byte[]) and Core's FileHeaderMessage) reads sequentially and ignores the trailing bytes;
         * this reader reads them only when bytes remain, inside its own try, and keeps them only when PhotoRules.trailerOk. */
        public string groupId = "";        // "" = not in a group; else 16 hex
        public int groupIndex = 0;
        public int groupCount = 0;
        public string captionId = "";      // "" = no caption; else the caption text message's id (hex)

        public FileTransfer()
        {
            uid = Guid.NewGuid().ToString("N");
            fileName = "New File";
            fileSize = 0;
            preview = null;
            completed = false;
            lastTimeStamp = 0;
            lastPacket = 0;
        }

        public FileTransfer(string in_name, Stream in_stream)
        {
            uid = Guid.NewGuid().ToString("N");
            fileName = in_name;
            fileStream = in_stream;
            fileSize = (ulong)fileStream.Length;
            preview = null;
            completed = false;
            lastTimeStamp = 0;
            lastPacket = 0;
        }

        public FileTransfer(string in_uid, string in_name, ulong in_size, byte[] in_preview = null)
        {
            uid = in_uid;
            fileName = in_name;
            fileSize = in_size;
            preview = in_preview;
            completed = false;
            lastTimeStamp = 0;
            lastPacket = 0;
        }

        public FileTransfer(byte[] bytes)
        {
            try
            {
                using (MemoryStream m = new MemoryStream(bytes))
                {
                    using (BinaryReader reader = new BinaryReader(m))
                    {
                        uid = reader.ReadString();
                        fileName = reader.ReadString();
                        fileSize = reader.ReadUInt64();

                        int data_length = reader.ReadInt32();
                        /* ★ S9 #46 r1 NIT: the preview length is the PEER's — a preview above PhotoRules.MaxPreviewBytes is
                         * skipped unread (never allocated); a length past the end of the header throws (the catch below). No
                         * sender sets a preview (0e85a4b8 and this app write 0), so nothing real is lost. */
                        if (PhotoRules.previewLengthOk(data_length))
                            preview = reader.ReadBytes(data_length);
                        else if (data_length > 0)
                        {
                            if (m.Length - m.Position < data_length)
                                throw new EndOfStreamException();
                            m.Seek(data_length, SeekOrigin.Current);
                        }

                        packetSize = reader.ReadInt32();

                        channel = reader.ReadInt32();

                        if (m.Position < m.Length)
                        {
                            readGroupTrailer(reader);
                        }
                    }
                }
            }
            catch (Exception e)
            {
                Logging.error("Exception occured while trying to construct FileTransfer from bytes: " + e);
            }
        }

        /** ★ S9 (#1244): the optional group trailer — read in its own try (a malformed trailer never spoils the header), kept
         *  only when valid; anything else leaves the file ungrouped. A fixed-word log, no value. */
        private void readGroupTrailer(BinaryReader reader)
        {
            try
            {
                string gid = reader.ReadString();
                int index = reader.ReadInt32();
                int count = reader.ReadInt32();
                string cap = reader.ReadString();
                if (gid.Length == 0)
                {
                    return;
                }
                if (PhotoRules.trailerOk(gid, index, count, cap))
                {
                    groupId = gid;
                    groupIndex = index;
                    groupCount = count;
                    captionId = cap.ToLowerInvariant();
                }
                else
                {
                    Logging.warn("File header: the group trailer was not valid, the file is shown alone");
                }
            }
            catch (Exception)
            {
                Logging.warn("File header: the group trailer could not be read, the file is shown alone");
            }
        }

        public byte[] getBytes()
        {
            using (MemoryStream m = new MemoryStream())
            {
                using (BinaryWriter writer = new BinaryWriter(m))
                {
                    writer.Write(uid);

                    writer.Write(fileName);

                    writer.Write(fileSize);

                    // Write the data
                    if (preview != null)
                    {
                        writer.Write(preview.Length);
                        writer.Write(preview);
                    }
                    else
                    {
                        writer.Write(0);
                    }

                    writer.Write(packetSize);

                    writer.Write(channel);

                    // ★ S9 (#1244): the group trailer — only for a file of a valid group (see the fields above)
                    if (groupId.Length > 0 && PhotoRules.trailerOk(groupId, groupIndex, groupCount, captionId))
                    {
                        writer.Write(groupId);
                        writer.Write(groupIndex);
                        writer.Write(groupCount);
                        writer.Write(captionId);
                    }
                }
                return m.ToArray();
            }
        }

        public byte[] getPacketData(ulong packet_num)
        {

            if ((ulong)Config.packetDataSize * packet_num >= fileSize)
                return null;

            ulong bytes_to_send_length = fileSize - ((ulong)Config.packetDataSize * packet_num);

            int packet_size = Config.packetDataSize;
            if(bytes_to_send_length < (ulong)packet_size)
            {
                packet_size = (int)bytes_to_send_length;
            }

            byte[] data = new byte[packet_size];

            fileStream.Seek((int)packet_num * Config.packetDataSize, SeekOrigin.Begin);
            fileStream.Read(data, 0, packet_size);

            return data;
        }

        public void updateActivity(ulong last_packet)
        {
            lastTimeStamp = Clock.getTimestamp();
            lastPacket = last_packet;
        }

    }

    class FilePacket
    {
        public string transfer_uid;
        public ulong packet_number = 0;
        public bool added = false;
        public long timestamp = 0;

        public FilePacket(string uid, ulong number)
        {
            transfer_uid = uid;
            packet_number = number;
            added = false;
            timestamp = Clock.getTimestamp();
        }

    }

    class TransferManager
    {
        private static Thread tm_thread = null;
        private static bool running = false;

        static List<FileTransfer> outgoingTransfers = new List<FileTransfer>();
        static List<FileTransfer> incomingTransfers = new List<FileTransfer>();

        static List<FilePacket> incomingPacketsLog = new List<FilePacket>();
        private static long lastSentPacketAt = 0;   // Clock seconds of the newest file packet sent (an outgoing transfer stamps nothing else)

        public static string downloadsPath = "Downloads";

        /* Q1-② (#267) + security-review MAJOR (`..`-traversal on downloads open/
         * delete): resolve a WEBVIEW-SUPPLIED file NAME against the Downloads root.
         * Returns the full path only when the name is a plain leaf that stays
         * inside the root; anything else (empty, separators, "..", rooted input,
         * or a canonical path escaping the root) → null. Shared by SettingsPage
         * (openDownload/deleteDownload) and DownloadsPage (open/delete) so the
         * guard lives ONCE.
         *
         * ★ handover sweep O-39 (#772): THE LAST SENTENCE USED TO SAY "C# names its own
         * paths (CLAUDE.md ground rule)", WHICH IS THE OPPOSITE OF WHAT THIS FUNCTION DOES.
         * Accepting a name the WebView supplied is this function's entire purpose. A comment
         * that states an invariant the code does not enforce is a defect by this project's own
         * rule, so here is the contract the code actually keeps:
         *
         *   NO WebView-supplied string is ever used as a PATH. A WebView-supplied LEAF NAME is
         *   accepted, and only through this function, which resolves it against a root C# owns
         *   and refuses on any escape.
         *
         * What the guard PROVES about the name it returns a path for, in order:
         *   · it contains no ".." anywhere, no '/' and no '\';
         *   · `Path.IsPathRooted` is false, so it names no drive and no share;
         *   · it is its own `Path.GetFileName`, so it carries no directory part at all;
         *   · it contains no character from `Path.GetInvalidFileNameChars()` — on Windows that
         *     set includes ':', which also kills an alternate-data-stream name;
         *   · and after `Path.GetFullPath`, the result still begins with the Downloads root
         *     followed by a separator, so a canonical form that escapes is refused as well.
         * Every one of those refuses rather than admits, and the catch returns null too, so a
         * name this function cannot resolve never reaches a filesystem call.
         *
         * ⚠ WHAT IT DOES NOT PROVE. It says nothing about how the file got its name at
         * RECEIVE time (`transfer.fileName` off the wire — be-cutover S16), and it does not
         * decide whether opening the file is safe, only which file is named. */
        public static string resolveDownloadPath(string file_name)
        {
            if (string.IsNullOrEmpty(file_name)) return null;
            // Q1 review (#266/#267 loop): the name must be a plain LEAF. Two cheap additions
            // to the existing rejects: (a) it must be its own Path.GetFileName (any directory
            // part at all → reject), and (b) it must contain no invalid file-name character —
            // on Windows that set includes ':', which kills an alternate-data-stream name
            // ("file.txt:secret") that the separator checks alone would let through. Both are
            // fail-closed and cannot reject a name that a real download could carry.
            if (file_name.Contains("..")
                || file_name.IndexOfAny(new char[] { '/', '\\' }) != -1
                || Path.IsPathRooted(file_name)
                || !string.Equals(Path.GetFileName(file_name), file_name, StringComparison.Ordinal)
                || file_name.IndexOfAny(Path.GetInvalidFileNameChars()) != -1)
            {
                Logging.error("Rejected download file name from WebView (len={0})", file_name.Length);   // ★ #1107 gate: the shape, never the peer-chosen name
                return null;
            }
            try
            {
                // Q1 review (#266/#267 loop): anchor the root without a trailing separator — a
                // downloadsPath that ends in one would make the root + separator re-check below
                // reject every legitimate file.
                string root = Path.TrimEndingDirectorySeparator(Path.GetFullPath(downloadsPath));
                string full = Path.GetFullPath(Path.Combine(root, file_name));
                if (!full.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal))
                {
                    Logging.error("Rejected download path escaping the Downloads root (len={0})", file_name.Length);   // ★ #1107 gate: the shape, never the name
                    return null;
                }
                return full;
            }
            catch (Exception)
            {
                return null;
            }
        }

        /* ★ CH3 (Session AD): is a FULL path a file INSIDE the Downloads root? The
         * containment leg of resolveDownloadPath, split out so the media purge (SContacts.
         * collectReceivedMedia) can ask it about a path C# WROTE at receive time
         * (FriendMessage.filePath, set at TransferManager.completeFileTransfer) — that path is
         * not WebView-supplied, but the purge deletes files, so it still refuses anything that
         * canonicalises outside the root (a corrupt or hand-edited history file must not turn
         * "delete my media" into "delete this path"). Fail-closed: null/empty, a relative path,
         * an escape and an exception all read false. */
        public static bool isInsideDownloadsRoot(string full_path)
        {
            if (string.IsNullOrEmpty(full_path)) return false;
            // a RELATIVE path would resolve against the process's current directory, which can
            // itself sit inside the root — refuse it before GetFullPath gets to guess (#772)
            if (!Path.IsPathRooted(full_path)) return false;
            try
            {
                string root = Path.TrimEndingDirectorySeparator(Path.GetFullPath(downloadsPath));
                string full = Path.GetFullPath(full_path);
                return full.StartsWith(root + Path.DirectorySeparatorChar, StringComparison.Ordinal)
                    && full.Length > root.Length + 1;
            }
            catch (Exception)
            {
                return false;
            }
        }

        public static void start()
        {
            if (running)
            {
                return;
            }

            downloadsPath = Path.Combine(Config.spixiUserFolder, "Downloads");

            running = true;
            // Start the thread
            tm_thread = new Thread(onUpdate);
            tm_thread.Name = "TransferManager_Update_Thread";
            tm_thread.Start();
        }

        /* ★ S10 F7 (#1254): a received file's part file showed in Downloads ("incoming-….ixipart") while it downloaded, and
         * an interrupted one stayed there for ever (an incoming transfer lives in memory only — nothing resumes it after a
         * restart). The part files live in Downloads/.partial now (the Downloads list reads the root only); at start:
         *   · ONCE (★ #46 r1 M2 — a legacy migration, recorded by .partial/.root-swept): every ROOT file whose leaf is C#'s
         *     part-file shape (S10FixRules.isPartLeaf — the pre-S10 location) goes. Once only, because the root holds the
         *     user's received files; a received file can no longer carry that shape anyway (S10FixRules.finalLeaf);
         *   · every PART file (isPartLeaf) in .partial older than 24 h (S10FixRules.partialDeletes) goes.
         * ★ #46 r1 (N1): a .partial that is a symlink / junction is never followed (S10FixRules.isReparse) — nothing in it is
         * deleted and no marker is written. Leaf-named inside C#'s own folders (never a WebView-supplied name). Fixed words
         * only in the log. Never throws. */
        private static void sweepPartFiles()
        {
            try
            {
                if (!Directory.Exists(downloadsPath))
                {
                    return;
                }
                string partial = Path.Combine(downloadsPath, S10FixRules.PartialFolder);
                if (Directory.Exists(partial) && S10FixRules.isReparse(File.GetAttributes(partial)))
                {
                    Logging.warn("Part file sweep skipped: the part folder is a link");
                    return;
                }
                string marker = Path.Combine(partial, S10FixRules.RootSweptMarker);
                if (!File.Exists(marker))
                {
                    foreach (string f in Directory.EnumerateFiles(downloadsPath))
                    {
                        string leaf = Path.GetFileName(f);
                        if (S10FixRules.isPartLeaf(leaf))
                        {
                            try { File.Delete(Path.Combine(downloadsPath, leaf)); } catch (Exception) { }
                        }
                    }
                    Directory.CreateDirectory(partial);
                    File.WriteAllBytes(marker, Array.Empty<byte>());
                }
                deletePartFiles(partial, true);
            }
            catch (Exception e)
            {
                Logging.warn("Part file sweep skipped (" + e.GetType().Name + ")");
            }
        }

        /** ★ #46 r1 (M3): Delete downloads (SettingsPage.onDeleteDownloads, after resetIncomingTransfers) — every part file
         *  in .partial goes too. Returns the count. Never throws. */
        public static int deleteAllPartFiles()
        {
            try
            {
                return deletePartFiles(Path.Combine(downloadsPath, S10FixRules.PartialFolder), false);
            }
            catch (Exception e)
            {
                Logging.warn("Part file delete skipped (" + e.GetType().Name + ")");
                return 0;
            }
        }

        /** The part files (isPartLeaf; staleOnly → older than 24 h) directly in `partial`; a linked folder → nothing. */
        private static int deletePartFiles(string partial, bool staleOnly)
        {
            if (!Directory.Exists(partial) || S10FixRules.isReparse(File.GetAttributes(partial)))
            {
                return 0;
            }
            int n = 0;
            DateTime now = DateTime.UtcNow;
            foreach (string f in Directory.EnumerateFiles(partial))
            {
                string leaf = Path.GetFileName(f);
                string full = Path.Combine(partial, leaf);
                try
                {
                    if (S10FixRules.partialDeletes(leaf, File.GetLastWriteTimeUtc(full), now, staleOnly))
                    {
                        File.Delete(full);
                        n++;
                    }
                }
                catch (Exception) { }
            }
            return n;
        }

        public static void onUpdate()
        {
            sweepPartFiles();   // ★ S10 F7 (#1254): at start, on this thread (off the UI thread); never throws
            try
            {
                while (running)
                {
                    lock (incomingTransfers)
                    {
                        foreach (FileTransfer transfer in incomingTransfers)
                        {
                            if (transfer.completed || transfer.fileStream == null)
                                continue;

                            if (transfer.lastTimeStamp == 0)
                                continue;

                            if (Clock.getTimestamp() - transfer.lastTimeStamp > Config.packetRequestTimeout)
                            {
                                requestFileData(transfer.sender, transfer.uid, transfer.lastPacket);
                            }
                        }

                    }
                    Thread.Sleep(1000);
                }
            } catch (ThreadInterruptedException)
            {
                // Thread interrupted, exit gracefully
            } catch (Exception)
            {

            }

            // Cleanup
            lock (outgoingTransfers)
            {
                foreach (var transfer in outgoingTransfers)
                {
                    if (transfer.fileStream != null)
                    {
                        transfer.fileStream.Dispose();
                    }
                }
                outgoingTransfers.Clear();
            }
            rearmClaims.clear();   // ★ S16 (#1311 (c)): a restarted manager may re-arm every unfinished sent file once again
            rearmLogged.clear();

            resetIncomingTransfers();
        }

        public static void stop()
        {
            if (!running)
            {
                return;
            }

            running = false;

            if (tm_thread != null)
            {
                tm_thread.Interrupt();
                tm_thread.Join();
                tm_thread = null;
            }
        }

        public static void resetIncomingTransfers()
        {
            lock (incomingTransfers)
            {
                foreach (var transfer in incomingTransfers)
                {
                    if (transfer.fileStream != null)
                    {
                        transfer.fileStream.Dispose();
                    }
                }
                incomingTransfers.Clear();

                incomingPacketsLog.Clear();
            }
        }

        public static FileTransfer prepareFileTransfer(string filename, Stream stream, string filepath = null, string transfer_id = "")
        {
            FileTransfer transfer = new FileTransfer(filename, stream);
            if (filepath != null)
                transfer.filePath = filepath;

            if (transfer_id != null && transfer_id != "")
                transfer.uid = transfer_id;
            lock (outgoingTransfers)
            {
                if (outgoingTransfers.Find(x => x.uid.SequenceEqual(transfer.uid)) != null)
                {
                    Logging.warn("Outgoing file transfer {0} already prepared.", transfer.uid);
                    return null;
                }

                outgoingTransfers.Add(transfer);
            }
            return transfer;
        }

        // #334 (Damir ask: cancel a sent-but-unaccepted file): sender-side abort —
        // dispose + drop the outgoing transfer and its packet log so a late Accept
        // finds nothing to serve (the same posture as a sender restart; the peer's
        // requestFileData loop then idles out). The DURABLE retraction rides the
        // message delete (no fileCancel protocol code exists — BE row; the peer's
        // row resurrect on reopen = the known C16 limitation).
        public static void removeOutgoingTransfer(string uid)
        {
            if (uid == null || uid == "")
            {
                return;
            }
            lock (outgoingTransfers)
            {
                FileTransfer transfer = outgoingTransfers.Find(x => x.uid == uid);
                if (transfer == null)
                {
                    return;
                }
                if (transfer.fileStream != null)
                {
                    try { transfer.fileStream.Dispose(); } catch (Exception) { }
                }
                outgoingTransfers.Remove(transfer);
            }
            removePacketsForFileTransfer(uid);
        }

        public static FileTransfer prepareIncomingFileTransfer(FileTransfer transfer)
        {
            /* ★ S9 A-9 (#1244 / #1245, CONTRACT §1f): an offer above PhotoRules.MaxReceiveBytes (100 MB) is refused here, before
             * anything is created or SetLength reserves the space (acceptFile keeps a second check). The caller treats null
             * as "not accepted" (SingleChatPage.onAcceptFile). Fixed words only. */
            if (transfer == null || transfer.fileSize > (ulong)PhotoRules.MaxReceiveBytes)   // ★ S10 P2 (#1254): the receive cap = the largest tier (100 MB)
            {
                Logging.warn("File offer refused: above the size cap");
                return null;
            }
            lock (incomingTransfers)
            {
                if (incomingTransfers.Find(x => x.uid.SequenceEqual(transfer.uid)) != null)
                {
                    Logging.warn("Incoming file transfer {0} already prepared.", transfer.uid);
                    return null;
                }
                incomingTransfers.Add(transfer);
            }

            Logging.info("File Transfer Size: {0}", transfer.fileSize);   // ★ S9 A-6: the size only — the name is the peer's

            return transfer;
        }

        // Check if a packet already exists in the incomingPackets log
        public static bool checkPacketLog(FilePacket packet)
        {
            foreach (FilePacket ipacket in incomingPacketsLog)
            {
                if (ipacket.transfer_uid.Equals(packet.transfer_uid) && ipacket.packet_number == packet.packet_number && ipacket.added)
                {
                    return true;
                }
            }
            return false;
        }

        public static void removePacketsForFileTransfer(string uid)
        {
            incomingPacketsLog.RemoveAll(item => item.transfer_uid == uid);
        }

        /** The newest file activity in Clock seconds: the last packet sent, or the last packet of a running incoming transfer;
         *  0 = none. The network pause of NetPauseFlags reads it. */
        public static long lastTransferActivity()
        {
            lock (incomingTransfers) return Math.Max(Volatile.Read(ref lastSentPacketAt),
                incomingTransfers.Where(f => !f.completed && f.fileStream != null).Select(f => Interlocked.Read(ref f.lastTimeStamp)).DefaultIfEmpty(0).Max());
        }

        public static bool sendFileData(Friend friend, string uid, ulong packet_number)
        {
            FileTransfer? transfer = TransferManager.getOutgoingTransfer(uid);
            if (transfer == null)
                return false;
            Volatile.Write(ref lastSentPacketAt, Clock.getTimestamp());

            using (MemoryStream m = new MemoryStream())
            {
                using (BinaryWriter writer = new BinaryWriter(m))
                {
                    writer.Write(uid);

                    writer.Write(packet_number);

                    Logging.trace("Sending file packet #{0}", packet_number);
                    byte[] data = transfer.getPacketData(packet_number);
                    
                    // Write the data
                    if (data != null)
                    {
                        writer.Write(data.Length);
                        writer.Write(data);
                    }
                    else
                    {
                        writer.Write(0);
                    }

                }

                SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.fileData, m.ToArray());


                StreamMessage message = new StreamMessage(friend.protocolVersion);
                message.type = StreamMessageCode.data;
                message.recipient = friend.walletAddress;
                message.sender = IxianHandler.getWalletStorage().getPrimaryAddress();
                message.data = spixi_message.getBytes();
                message.requireRcvConfirmation = true;

                CoreStreamProcessor.sendMessage(friend, message, false, false, false, !message.requireRcvConfirmation);

            }

            var chat_friend = friend;
            if (transfer.groupAddress != null)
            {
                chat_friend = FriendList.getFriend(transfer.groupAddress);
                if (chat_friend == null)
                {
                    return false;
                }
            }

            var chat_page = Utils.getChatPage(chat_friend);
            if (chat_page != null)
            {
                ulong totalPackets = transfer.fileSize / (ulong)transfer.packetSize;
                ulong fp = 0;
                bool complete = false;
                if(totalPackets == packet_number)
                {
                    fp = 100;
                    complete = true;
                }else
                {
                    fp = packet_number * 100 / totalPackets;
                }

                chat_page.updateFile(uid, fp.ToString(), complete, transfer.channel);   // ★ #1166 A-N4: the transfer's own channel
            }

            return true;
        }

        public static bool receiveFileData(byte[] data, Address sender)
        {
            Logging.trace("Received File Data");

            byte[] file_data = null;
            try
            {
                using (MemoryStream m = new MemoryStream(data))
                {
                    using (BinaryReader reader = new BinaryReader(m))
                    {
                        string uid = reader.ReadString();
                        ulong packet_number = reader.ReadUInt64();

                        FilePacket packet = new FilePacket(uid, packet_number);
                        if (checkPacketLog(packet))
                            return false;

                        int data_length = reader.ReadInt32();
                        if (data_length > 0)
                            file_data = reader.ReadBytes(data_length);

                        Logging.trace("File Uid: {0} Packet #{1}", uid, packet_number);

                        FileTransfer transfer = TransferManager.getIncomingTransfer(uid);
                        if (transfer == null)
                            return false;

                        lock(transfer)
                        {    

                            // Check if the transfer is already completed
                            if (transfer.completed)
                                return false;

                            // Check if this is the next packet to process
                            if (transfer.lastPacket != packet_number)
                                return false;

                            if ((uint)transfer.packetSize * packet_number >= transfer.fileSize)
                            {
                                return false;
                            }


                            long bytes_to_write_length = (long)(transfer.fileSize - ((uint)transfer.packetSize * packet_number));

                            int packet_size = transfer.packetSize;
                            if (bytes_to_write_length < packet_size)
                            {
                                packet_size = (int)bytes_to_write_length;
                            }

                            incomingPacketsLog.Add(packet);

                            transfer.fileStream.Seek(transfer.packetSize * (int)packet_number, SeekOrigin.Begin);
                            transfer.fileStream.Write(file_data, 0, packet_size);

                            transfer.updateActivity(packet_number + 1);

                            ulong new_packet_number = packet_number + 1;
                            if (new_packet_number * (ulong)transfer.packetSize >= transfer.fileSize)
                            {
                                completeFileTransfer(sender, uid);
                                sendFileTransferCompleted(sender, uid);
                                return true;
                            }
                            requestFileData(sender, uid, new_packet_number);
                        }
                    }
                }
            }
            catch (Exception e)
            {
                Logging.error("Exception occured while receiving file data from bytes: " + e);
            }

            return true;
        }

        public static bool receiveAcceptFile(Friend friend, string uid)
        {
            FileTransfer? transfer = TransferManager.getOutgoingTransfer(uid);
            if (transfer == null)
                return false;
          
            // Send first packet
            return TransferManager.sendFileData(friend, uid, 0);
        }


        /* ★ S16 (#1311 (c)): the unfinished-sent-file re-arm (SpixiLocalStorageCallbacks) runs ONCE per transfer id per session —
         * it ran on every message load and re-opened / re-failed the same file (1 436 error lines in 3.5 h). claimRearm is true
         * only the first time for an id; hasOutgoing is the EXACT id under the list lock (getOutgoingTransfer below is a
         * substring match, unlocked). The claims clear with the outgoing list at the manager's stop cleanup (onUpdate). */
        private static readonly S16FixRules.RearmLedger rearmClaims = new S16FixRules.RearmLedger();

        public static bool claimRearm(string uid)
        {
            return rearmClaims.claim(uid);
        }

        /* ★ S16 #46 r1 (R3 m1): a re-arm that failed — the claim is KEPT only when the source is gone (a retry cannot help) and
         * released on any other failure (the next message load tries again); true = write the error line (once per id, the
         * second ledger). S16FixRules.rearmFailure. */
        private static readonly S16FixRules.RearmLedger rearmLogged = new S16FixRules.RearmLedger();

        public static bool rearmFailed(string uid, Exception e)
        {
            return S16FixRules.rearmFailure(uid, e, rearmClaims, rearmLogged);
        }

        public static bool hasOutgoing(string uid)
        {
            if (string.IsNullOrEmpty(uid))
            {
                return false;
            }
            lock (outgoingTransfers)
            {
                return outgoingTransfers.Exists(x => x.uid == uid);
            }
        }

        public static FileTransfer? getOutgoingTransfer(string uid)
        {
            FileTransfer transfer = outgoingTransfers.Where(x => x.uid.Contains(uid)).FirstOrDefault();
            return transfer;
        }

        public static FileTransfer? getIncomingTransfer(string uid)
        {
            FileTransfer? transfer = incomingTransfers.Where(x => x.uid.Contains(uid)).FirstOrDefault();
            return transfer;
        }

        public static void completeFileTransfer(Address sender, string uid)
        {
            Friend? friend = FriendList.getFriend(sender);
            if (friend == null)
                return;

            bool incoming = true;
            FileTransfer? transfer = TransferManager.getIncomingTransfer(uid);
            if (transfer == null)
            {
                incoming = false;
                transfer = TransferManager.getOutgoingTransfer(uid);
                if (transfer == null)
                {
                    return;
                }
            }

            transfer.fileStream.Close();
            transfer.fileStream.Dispose();
            
            if(incoming && transfer.fileName != null && transfer.fileName != "")
            {
                /* ★ S9 A-6 (#1245, CONTRACT §1f): the stored name is the peer's name SANITIZED (PhotoRules.SafeFileName — a
                 * plain leaf on every OS) and C# chooses the final path: Downloads/<safe name>, a collision → "<name> (n)<ext>".
                 * The result is re-checked against the Downloads root before the move (fail-closed). */
                string safe_name = S10FixRules.finalLeaf(PhotoRules.SafeFileName(transfer.fileName));   // ★ S10 #46 r1 (M2): never a part-file leaf
                string final_file_path = Path.Combine(downloadsPath, safe_name);
                int instance_num = 0;
                while (File.Exists(final_file_path) && instance_num < 10000)
                {
                    instance_num++;
                    final_file_path = Path.Combine(downloadsPath, PhotoRules.collisionName(safe_name, instance_num));
                }
                if (!isInsideDownloadsRoot(Path.GetFullPath(final_file_path)) || File.Exists(final_file_path))
                {
                    final_file_path = Path.Combine(downloadsPath, "file-" + Guid.NewGuid().ToString("N"));
                }
                File.Move(transfer.filePath, final_file_path);
                SFileOwners.wrote(Path.GetFileName(final_file_path), "", true);   // nobody's until its message is found below
                transfer.filePath = final_file_path;
                transfer.fileName = Path.GetFileName(final_file_path);
            }

            transfer.completed = true;

            removePacketsForFileTransfer(uid);

            if(incoming)
            {
                lock (incomingTransfers)
                {
                    incomingTransfers.Remove(transfer);
                }
            }else
            {
                lock (outgoingTransfers)
                {
                    outgoingTransfers.Remove(transfer);
                }
            }

            var chat_friend = friend;
            if (transfer.groupAddress != null)
            {
                chat_friend = FriendList.getFriend(transfer.groupAddress);
                if (chat_friend == null)
                {
                    return;
                }
            }

            /* ★ S9 #46 r4: the row of THIS direction only — a peer's offer that reuses MY transfer id must never complete (and
             * re-path) my sent row, and the reverse (my Sent copy would stop being named and the sweep would delete it). */
            FriendMessage? fm = chat_friend.getMessages(transfer.channel)?.Find(x => x.transferId == uid && x.localSender != incoming);
            if (fm == null)
            {
                return;
            }
            if (incoming) SFileOwners.wrote(Path.GetFileName(transfer.filePath), Crypto.hashToString(fm.id), true);
            fm.completed = true;
            fm.filePath = transfer.filePath;

            IxianHandler.localStorage.requestWriteMessages(chat_friend.walletAddress, transfer.channel);

            var chat_page = Utils.getChatPage(chat_friend);
            if (chat_page != null)
            {
                chat_page.updateFile(uid, "100", true, transfer.channel);   // ★ #1166 A-N4: the transfer's own channel (it has left the lists by now)
            }
        }

        public static void sendFileTransferCompleted(Address sender, string uid)
        {
            Friend friend = FriendList.getFriend(sender);
            if (friend == null)
                return;

            SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.fileFullyReceived, Crypto.stringToHash(uid));

            StreamMessage message = new StreamMessage(friend.protocolVersion);
            message.type = StreamMessageCode.data;
            message.recipient = friend.walletAddress;
            message.sender = IxianHandler.getWalletStorage().getPrimaryAddress();
            message.data = spixi_message.getBytes();

            CoreStreamProcessor.sendMessage(friend, message, true, true, false);
        }

        public static void requestFileData(Address sender, string uid, ulong packet_number)
        {
            Logging.trace("Requesting File Data, packet #{0}", packet_number);
            Friend? friend = FriendList.getFriend(sender);
            if (friend == null)
                return;

            using (MemoryStream m = new MemoryStream())
            {
                using (BinaryWriter writer = new BinaryWriter(m))
                {
                    writer.Write(uid);

                    writer.Write(packet_number);

                }

                SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.requestFileData, m.ToArray());

                StreamMessage message = new StreamMessage(friend.protocolVersion);
                message.type = StreamMessageCode.data;
                message.recipient = friend.walletAddress;
                message.sender = IxianHandler.getWalletStorage().getPrimaryAddress();
                message.data = spixi_message.getBytes();
                message.requireRcvConfirmation = true;

                CoreStreamProcessor.sendMessage(friend, message, false, false, false, !message.requireRcvConfirmation);

                FileTransfer? transfer = TransferManager.getIncomingTransfer(uid);
                if (transfer == null)
                    return;

                var chat_friend = friend;
                if (transfer.groupAddress != null)
                {
                    chat_friend = FriendList.getFriend(transfer.groupAddress);
                    if (chat_friend == null)
                    {
                        return;
                    }
                }

                var chat_page = Utils.getChatPage(chat_friend);
                if (chat_page != null)
                {
                    ulong totalPackets = transfer.fileSize / (ulong)transfer.packetSize;
                    ulong fp = 0;
                    if (packet_number > 0
                        && totalPackets > 0)
                    {
                        fp = (packet_number - 1) * 100 / totalPackets;
                    }
                    chat_page.updateFile(uid, fp.ToString(), false, transfer.channel);   // ★ #1166 A-N4
                }
            }
        }

        public static void acceptFile(Friend friend, string uid)
        {
            using (MemoryStream m = new MemoryStream())
            {
                using (BinaryWriter writer = new BinaryWriter(m))
                {
                    writer.Write(uid);
                }

                FileTransfer transfer = getIncomingTransfer(uid);
                if (transfer == null)
                    return;

                /* ★ S10 #46 r2 (m-6): already accepted (its part file is open) → nothing: no second part file, no second
                 * acceptFile to the peer (a double tap, "Download all" over a started photo). */
                if (transfer.fileStream != null)
                {
                    Logging.info("File accept skipped: already in progress");
                    return;
                }

                Logging.info("Accepting file");   // ★ S9 A-6: fixed words — the name is the peer's

                // ★ S9 A-9 (#1245): the belt behind prepareIncomingFileTransfer — never reserve more than the cap
                if (transfer.fileSize > (ulong)PhotoRules.MaxReceiveBytes)   // ★ S10 P2 (#1254)
                {
                    Logging.warn("File accept refused: above the size cap");
                    lock (incomingTransfers)
                    {
                        incomingTransfers.Remove(transfer);
                    }
                    return;
                }

                transfer.lastTimeStamp = Clock.getTimestamp();

                // ★ S9 A-6 (#1245): the part file is C#'s own name (never the peer's name or uid in a path)
                // ★ S10 F7 (#1254): …in Downloads/.partial (created on demand) — completeFileTransfer moves it into the root
                string partialDir = Path.Combine(downloadsPath, S10FixRules.PartialFolder);
                Directory.CreateDirectory(partialDir);
                transfer.filePath = Path.Combine(partialDir, PhotoRules.partFileName(Guid.NewGuid().ToString("N")));

                transfer.fileStream = File.Create(transfer.filePath);
                transfer.fileStream.SetLength((long)transfer.fileSize);

                SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.acceptFile, m.ToArray());

                StreamMessage message = new StreamMessage(friend.protocolVersion);
                message.type = StreamMessageCode.data;
                message.recipient = friend.walletAddress;
                message.sender = IxianHandler.getWalletStorage().getPrimaryAddress();
                message.data = spixi_message.getBytes();

                CoreStreamProcessor.sendMessage(friend, message);
            }
        }

    }
}
