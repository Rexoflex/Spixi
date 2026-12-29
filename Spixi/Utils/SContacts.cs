using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;

namespace SPIXI
{
    /// <summary>
    /// Remove a contact, leave a group or a bot room and delete a history, each by ADDRESS. Home and Contact details
    /// call the same members, so the two entries cannot disagree. Also the files that go with a history: the received
    /// files in Downloads (collectReceivedMedia, purgeFiles) and my own Sent copies (scheduleSentSweep).
    /// FriendList.removeFriend refuses a contact who is in a group. sharedGroups lists those groups, so that the shell
    /// can show them and removeContact can leave them first: one verb, one order.
    /// </summary>
    public static class SContacts
    {
        /// <summary>The groups this contact is a member of — (nickname, address) pairs, flat.</summary>
        public static List<string> sharedGroups(Friend friend)
        {
            List<string> pairs = new List<string>();
            if (friend == null || friend.walletAddress == null)
            {
                return pairs;
            }
            try
            {
                // snapshot the reference ONCE — sortFriends() reassigns the field without
                // a lock, so lock + iterate must use one object (ContactDetails loop n4)
                var friendsRef = FriendList.friends;
                lock (friendsRef)   // Core locks this same object in isFriendInGroup
                {
                    foreach (Friend f in friendsRef)
                    {
                        if (f.type == FriendType.Group && f.users != null && f.users.hasUser(friend.walletAddress))
                        {
                            pairs.Add(f.nickname ?? "");
                            pairs.Add(f.walletAddress.ToString());
                        }
                    }
                }
            }
            catch (Exception)
            {
                Logging.warn("sharedGroups enumeration failed");   // no ex.Message — a friend's nickname/address must not reach the log
                pairs.Clear();
            }
            return pairs;
        }

        /// <summary>
        /// Am I the owner of this private GROUP? Groups only: a bot room's getOwner() is the first entry of a roster that
        /// changes. Raw addresses, never thrown.
        /// </summary>
        public static bool amOwner(Friend? group)
        {
            if (group == null || group.type != FriendType.Group)
            {
                return false;
            }
            try
            {
                var ownerAddress = group.users.getOwner();
                var selfAddress = IxianHandler.getWalletStorage().getPrimaryAddress();
                return ownerAddress != null && selfAddress != null && ownerAddress.SequenceEqual(selfAddress);
            }
            catch (Exception)
            {
                return false;
            }
        }

        /// <summary>The kind of a chats row (the 9th argument of addChat): "bot", "owner" = a private group that I own, "group", or "" = a person.</summary>
        public static string rowKind(Friend friend) => friend.bot ? "bot" : amOwner(friend) ? "owner" : friend.type == FriendType.Group ? "group" : "";

        /// <summary>
        /// Leave ONE group or bot room: send the leave notice, then remove the record at once, with no wait for an answer.
        /// Returns true when the record is gone; false for a friend that is not a group or a bot room, and when the
        /// removal was refused.
        /// Keep this order: the record must be gone before the answer of the room can arrive. Do not bring back a wait for it
        /// (the reason is in Core, StreamClientManager.getClient: docs/security-review-for-be-engineer.md §1e-6).
        /// </summary>
        public static bool leaveGroup(Friend group)
        {
            if (group == null || (!group.bot && group.type != FriendType.Group))
            {
                return false;
            }
            /* The notice of a group can throw before anything is sent: Core throws when the bot info is null, when it must
             * send through the owner (the room hides its participants, or a member is not a contact) and the owner is not
             * a contact, and when it asks an empty roster for the owner. The local removal must still run, so the throw
             * is caught here. No address in the log line. */
            try
            {
                CoreStreamProcessor.sendLeave(group, null);
            }
            catch (Exception ex)
            {
                // The exception TYPE only. Core formats the group address into the message.
                Logging.warn("leaveGroup: the leave notice could not be sent (" + ex.GetType().Name + ") — removing the group locally");
            }
            // Report the LOCAL removal. removeContact maps false to "fail", so a refused
            // removal must not read as a completed leave.
            bool removed = FriendList.removeFriend(group);
            CoreMessageWriter.arrivals.forgetAddress(group.walletAddress.ToString());   // what the arrival guard keeps for this address goes, also when the removal was refused
            if (!removed)
            {
                Logging.warn("leaveGroup: the local removal was refused");
            }
            else
            {
                // What leaves with a left room: the agent answer and the favourite mark, the reaction mark, the declined app
                // invites, the rows of SPeerLocalStores (joined apps, played clips, photo groups, threads and the agent work that waits), my Sent copies that
                // no history names any more (a sweep, off this thread), the kept media of the chat (never throws), the kept
                // voice recording, and the mute setting of this address.
                SChatPrefs.forgetAgent(group.walletAddress?.ToString()); SChatPrefs.setFavorite(group.walletAddress?.ToString(), false);
                SReactionFlags.clear(group.walletAddress?.ToString());
                SAppDeclines.clear(group.walletAddress?.ToString());
                SPeerLocalStores.forget(group.walletAddress?.ToString());
                scheduleSentSweep();
                ChatMediaStore.deleteChat(group.walletAddress);
                SPIXI.VoIP.VoiceClips.forget(group.walletAddress?.ToString() ?? "");   // the kept recording leaves with the record
                SNotificationPrefs.forgetContact(group.walletAddress?.ToString());
            }
            UIHelpers.shouldRefreshContacts = true;
            return removed;
        }

        /// <summary>
        /// Remove a contact (the ContactDetails.onRemove body, address-scoped). Bots and
        /// groups take the leave path. `leaveSharedGroups` = the user chose, on the
        /// remove-contact sheet, to leave every group both are in FIRST — otherwise
        /// Core refuses and the result is "blocked" with the group pairs.
        /// Result: "ok" (person removed) | "left" (group/bot leave sent) | "blocked" (+ pairs) | "fail".
        /// </summary>
        public static string removeContact(Friend friend, bool leaveSharedGroups, out List<string> blockers)
        {
            blockers = new List<string>();
            if (friend == null)
            {
                return "fail";
            }
            if (friend.bot || friend.type == FriendType.Group)
            {
                // a group or a bot room is LEFT, not removed: the answer is "left", so that the shell does not say "Contact removed"
                return leaveGroup(friend) ? "left" : "fail";
            }
            if (leaveSharedGroups)
            {
                // leave each shared group first — the same removeFriend order Core wants
                List<string> pairs = sharedGroups(friend);
                for (int i = 1; i < pairs.Count; i += 2)
                {
                    try
                    {
                        Friend? g = FriendList.getFriend(new Address(pairs[i]));
                        if (g != null)
                        {
                            leaveGroup(g);
                        }
                    }
                    catch (Exception)
                    {
                        Logging.warn("removeContact: leave group failed");   // no ex.Message — an Address ctor error carries the token
                    }
                }
            }
            if (FriendList.removeFriend(friend))
            {
                CoreMessageWriter.arrivals.forgetAddress(friend.walletAddress.ToString());   // what the arrival guard keeps for this address goes
                UIHelpers.shouldRefreshContacts = true;
                // What leaves with a removed contact: the agent answer and the favourite mark, the kept sighting, the reaction
                // mark, the declined app invites, the rows of SPeerLocalStores (joined apps, played clips, photo groups, threads and the agent work that waits),
                // my Sent copies that no history names any more (a sweep, off this thread), the kept media of the chat (never
                // throws), the kept voice recording, and the mute setting of this address.
                SChatPrefs.forgetAgent(friend.walletAddress?.ToString()); SChatPrefs.setFavorite(friend.walletAddress?.ToString(), false);
                SSightingStore.forget(friend.walletAddress?.ToString());
                SReactionFlags.clear(friend.walletAddress?.ToString());
                SAppDeclines.clear(friend.walletAddress?.ToString());
                SPeerLocalStores.forget(friend.walletAddress?.ToString());
                scheduleSentSweep();
                ChatMediaStore.deleteChat(friend.walletAddress);
                SPIXI.VoIP.VoiceClips.forget(friend.walletAddress?.ToString() ?? "");   // the kept recording leaves with the record
                SNotificationPrefs.forgetContact(friend.walletAddress?.ToString());
                return "ok";
            }
            blockers = sharedGroups(friend);
            return blockers.Count > 0 ? "blocked" : "fail";
        }

        /* "Delete media and files" of a deleted history, in two halves, so that a deletion that is refused never costs
         * the user a file. collectReceivedMedia lists the files BEFORE the deletion (the history is gone after it);
         * purgeFiles deletes them AFTER the deletion succeeded. The callers run them only for a verb with ":media".
         * The history files are parsed HERE (readMessagesRaw), in Core's own format, and not with Core's
         * readLastMessages: that reader calls localStorageCallbacks.processMessage for each row, and the app's callback
         * opens a FileStream for each outgoing transfer that is not complete. A file that does not parse is skipped.
         * Only RECEIVED files inside the Downloads root are listed. A SENT row is never listed here: its path is the
         * user's own file, anywhere on the device, or my own copy in Sent/ (which goes with the Sent sweep). */

        /** Whether a read was complete: false when ANY history file or folder could not be read in full. */
        private sealed class ReadStatus
        {
            public bool complete = true;
        }

        private static List<FriendMessage> readMessagesRaw(string path)
        {
            return readMessagesRaw(path, null);
        }

        private static List<FriendMessage> readMessagesRaw(string path, ReadStatus? status)
        {
            List<FriendMessage> messages = new List<FriendMessage>();
            try
            {
                // FileShare.Delete too: Core's writer swaps the file with File.Replace, and Windows refuses that while a
                // handle without Delete sharing is open.
                using (BinaryReader reader = new BinaryReader(new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)))
                {
                    reader.ReadInt32();          // version
                    reader.ReadString();         // address
                    int num_messages = reader.ReadInt32();
                    for (int i = 0; i < num_messages; i++)
                    {
                        int msg_len = reader.ReadInt32();
                        if (msg_len <= 0 || msg_len > 16 * 1024 * 1024)
                        {
                            if (status != null)
                            {
                                status.complete = false;   // a partial list
                            }
                            break;
                        }
                        messages.Add(new FriendMessage(reader.ReadBytes(msg_len)));
                    }
                }
            }
            catch (Exception e)
            {
                // the TYPE only — the path names the peer
                Logging.warn("readMessagesRaw: a history file did not parse (" + e.GetType().Name + ")");
                if (status != null)
                {
                    status.complete = false;
                }
            }
            return messages;
        }

        private static IEnumerable<FriendMessage> allMessagesOnDisk(Address wallet)
        {
            return allMessagesOnDisk(wallet, null);
        }

        private static IEnumerable<FriendMessage> allMessagesOnDisk(Address wallet, ReadStatus? status)
        {
            string chats_root = Path.Combine(IxianHandler.localStorage.documentsPath, "Chats", wallet.ToString());
            if (!Directory.Exists(chats_root))
            {
                yield break;
            }
            string[] channel_dirs;
            try
            {
                channel_dirs = Directory.GetDirectories(chats_root);
            }
            catch (Exception)
            {
                if (status != null)
                {
                    status.complete = false;
                }
                yield break;
            }
            foreach (string channel_dir in channel_dirs)
            {
                string[] files;
                try
                {
                    files = Directory.GetFiles(channel_dir, "*.ixi");
                }
                catch (Exception)
                {
                    if (status != null)
                    {
                        status.complete = false;
                    }
                    continue;
                }
                foreach (string f in files)
                {
                    foreach (FriendMessage fm in readMessagesRaw(f, status))
                    {
                        yield return fm;
                    }
                }
            }
        }

        /// <summary>receivedMediaPathOf for SharedItems (chat info) and for the sender match of Downloads: one rule, one home.</summary>
        internal static string? receivedMediaPathOfPublic(FriendMessage fm)
        {
            return receivedMediaPathOf(fm);
        }

        /// <summary>The Downloads-root path a received file transfer row resolves to, or null.</summary>
        private static string? receivedMediaPathOf(FriendMessage fm)
        {
            if (fm == null || fm.type != FriendMessageType.fileHeader || fm.localSender || !fm.completed || string.IsNullOrEmpty(fm.filePath))
            {
                return null;
            }
            if (TransferManager.isInsideDownloadsRoot(fm.filePath))
            {
                return Path.GetFullPath(fm.filePath);
            }
            // A path recorded under an old container root: the same leaf under today's root, but ONLY when the recorded
            // parent was a Downloads folder itself. The leaf came from the peer, so a path with any "." or ".." segment is
            // never re-rooted (a path from an old container never has one).
            if (hasDotSegment(fm.filePath))
            {
                return null;
            }
            string leaf = Path.GetFileName(fm.filePath);
            string? parent = null;
            try { parent = Path.GetFileName(Path.GetDirectoryName(fm.filePath)); } catch (Exception) { }
            string rootName = Path.GetFileName(Path.TrimEndingDirectorySeparator(TransferManager.downloadsPath));
            if (string.IsNullOrEmpty(leaf) || string.IsNullOrEmpty(parent) || !string.Equals(parent, rootName, StringComparison.Ordinal))
            {
                return null;
            }
            string rerooted = Path.Combine(TransferManager.downloadsPath, leaf);
            return TransferManager.isInsideDownloadsRoot(rerooted) ? Path.GetFullPath(rerooted) : null;
        }

        /* true when any directory-separator-delimited segment of the path is `.` or `..`
         * (both separators, both platforms; the raw recorded string, never a canonicalised one —
         * canonicalising is exactly what would hide the segment). */
        private static bool hasDotSegment(string path)
        {
            if (string.IsNullOrEmpty(path)) return false;
            foreach (string seg in path.Split(new[] { '/', '\\' }))
            {
                if (seg == "." || seg == "..") return true;
            }
            return false;
        }

        /* My Sent copies leave with the history that names them. <spixiUserFolder>/Sent/<uid><ext> are C#'s own copies
         * of the photos and files that I sent. scheduleSentSweep runs OFF the UI thread, AFTER a deletion (one history,
         * a contact removal, a room leave): it deletes every DIRECT child of Sent/ whose name is a sent copy
         * (PhotoRules.isSentCopyName), that is older than SentSweepMinAgeSeconds (a send in flight is never touched) and
         * that NO remaining history names as the path of a sent file. deleteAllSentCopies (the account wipe, delete all
         * history) deletes every sent copy and every pending photo. Never throws; logs a count only. */
        public const long SentSweepMinAgeSeconds = 600;
        private static int sentSweepRunning = 0;

        private static string sentFolder()
        {
            return Path.Combine(Config.spixiUserFolder, PhotoRules.SentFolderName);
        }

        private static int sentSweepAgain = 0;   // a request while a sweep runs: one more pass after it

        public static void scheduleSentSweep()
        {
            System.Threading.Interlocked.Exchange(ref sentSweepAgain, 1);
            if (System.Threading.Interlocked.CompareExchange(ref sentSweepRunning, 1, 0) != 0)
            {
                return;   // the running sweep sees the flag and runs once more (it reads every history again)
            }
            System.Threading.Tasks.Task.Run(() =>
            {
                while (true)
                {
                    while (System.Threading.Interlocked.Exchange(ref sentSweepAgain, 0) == 1)
                    {
                        sweepSentOnce();
                    }
                    System.Threading.Interlocked.Exchange(ref sentSweepRunning, 0);
                    // a request that came in between the last pass and the release: take the slot back and run again
                    if (System.Threading.Volatile.Read(ref sentSweepAgain) == 0
                        || System.Threading.Interlocked.CompareExchange(ref sentSweepRunning, 1, 0) != 0)
                    {
                        return;
                    }
                }
            });
        }

        /** One pass (OFF the UI thread). If ANY history read failed or was partial, NOTHING is deleted. */
        private static void sweepSentOnce()
        {
            int deleted = 0;
            try
            {
                string dir = sentFolder();
                if (!Directory.Exists(dir))
                {
                    return;
                }
                HashSet<string> named = new HashSet<string>(StringComparer.Ordinal);
                ReadStatus status = new ReadStatus();
                List<Friend> all;
                lock (FriendList.friends)
                {
                    all = new List<Friend>(FriendList.friends);
                }
                foreach (Friend f in all)
                {
                    if (f == null || f.walletAddress == null)
                    {
                        continue;
                    }
                    foreach (FriendMessage fm in allMessagesOnDisk(f.walletAddress, status))
                    {
                        // named by LEAF (with a "Sent" parent): a path recorded under an older app root still counts
                        string? sentLeaf = fm.localSender && fm.type == FriendMessageType.fileHeader ? PhotoRules.sentLeafOf(fm.filePath) : null;
                        if (sentLeaf != null)
                        {
                            named.Add(sentLeaf);
                        }
                    }
                }
                if (!status.complete)
                {
                    Logging.warn("Sent sweep skipped: a history could not be read in full");
                    return;
                }
                DateTime now = DateTime.UtcNow;
                List<KeyValuePair<string, double>> leaves = new List<KeyValuePair<string, double>>();
                foreach (string path in Directory.EnumerateFiles(dir, "*", SearchOption.TopDirectoryOnly))
                {
                    try
                    {
                        leaves.Add(new KeyValuePair<string, double>(Path.GetFileName(path), (now - File.GetLastWriteTimeUtc(path)).TotalSeconds));
                    }
                    catch (Exception)
                    {
                    }
                }
                foreach (string leaf in PhotoRules.sentSweepVictims(leaves, named, status.complete, SentSweepMinAgeSeconds))
                {
                    try
                    {
                        File.Delete(Path.Combine(dir, leaf));
                        deleted++;
                    }
                    catch (Exception)
                    {
                    }
                }
            }
            catch (Exception e)
            {
                Logging.warn("Sent sweep stopped (" + e.GetType().Name + ")");
            }
            if (deleted > 0)
            {
                Logging.info("Sent sweep removed " + deleted + " files");
            }
        }

        /** The account is wiped / every history deleted: every sent copy and pending photo goes (direct children only). */
        public static void deleteAllSentCopies()
        {
            try
            {
                string dir = sentFolder();
                if (!Directory.Exists(dir))
                {
                    return;
                }
                foreach (string path in Directory.EnumerateFiles(dir, "*", SearchOption.TopDirectoryOnly))
                {
                    string leaf = Path.GetFileName(path);
                    if (PhotoRules.isSentCopyName(leaf) || PhotoRules.isPendingName(leaf))
                    {
                        try { File.Delete(path); } catch (Exception) { }
                    }
                }
            }
            catch (Exception e)
            {
                Logging.warn("Sent copies could not be removed (" + e.GetType().Name + ")");
            }
        }

        public static List<string> collectReceivedMedia(Friend friend)
        {
            List<string> paths = new List<string>();
            if (friend == null || friend.walletAddress == null)
            {
                return paths;
            }
            try
            {
                foreach (FriendMessage fm in allMessagesOnDisk(friend.walletAddress))
                {
                    string? full = receivedMediaPathOf(fm);
                    if (full != null && !paths.Contains(full))
                    {
                        paths.Add(full);
                    }
                }
            }
            catch (Exception e)
            {
                // the TYPE only: a path or an address could ride the message
                Logging.error("collectReceivedMedia failed: " + e.GetType().Name);
            }
            return paths;
        }

        /// <summary>Delete the files collectReceivedMedia listed for `owner`, sparing any path another
        /// contact's history names. Background work (Task.Run at the call sites). Returns the count deleted.</summary>
        public static int purgeFiles(List<string> paths, Address? owner)
        {
            int deleted = 0;
            if (paths == null || paths.Count == 0)
            {
                return 0;
            }
            try
            {
                List<Friend> others;
                lock (FriendList.friends)
                {
                    others = new List<Friend>(FriendList.friends);
                }
                foreach (Friend other in others)
                {
                    if (other == null || other.walletAddress == null || (owner != null && other.walletAddress.SequenceEqual(owner)))
                    {
                        continue;
                    }
                    foreach (FriendMessage fm in allMessagesOnDisk(other.walletAddress))
                    {
                        string? full = receivedMediaPathOf(fm);
                        if (full != null)
                        {
                            paths.Remove(full);
                        }
                    }
                    if (paths.Count == 0)
                    {
                        return 0;
                    }
                }
            }
            catch (Exception e)
            {
                Logging.error("purgeFiles: the other-contact walk failed (" + e.GetType().Name + ") — nothing deleted");
                return 0;
            }
            /* An OPEN chat of the owner is told by the CALLER after this returns (HomePage.schedulePurge, on the main
             * thread: refreshHeldFileRows of that chat page): the purge holds paths, not rows, and runs off the UI thread.
             * Another contact's chat is never affected: a path that another history names is spared above. */
            foreach (string path in paths)
            {
                try
                {
                    // re-checked at delete time — the list is a snapshot, the root is the rule
                    if (!TransferManager.isInsideDownloadsRoot(path))
                    {
                        continue;
                    }
                    if (File.Exists(path))
                    {
                        File.Delete(path);
                        deleted++;
                    }
                }
                catch (Exception e)
                {
                    Logging.warn("purgeFiles: one file could not be deleted (" + e.GetType().Name + ")");
                }
            }
            // The owner's received files are gone, and so is what was kept from them. Keep this AFTER the file deletes:
            // a decode that still found a file read the store's generation before this call moves it. A null owner is safe.
            ChatMediaStore.deleteChat(owner);
            return deleted;
        }

        /// <summary>Delete the chat history of one contact (the ContactDetails.onRemoveHistory body, address-scoped).</summary>
        public static bool removeHistory(Friend friend)
        {
            if (friend == null)
            {
                return false;
            }
            SAgentWork.forget(friend.walletAddress.ToString()); if (!friend.deleteHistory())   // what waits goes out while its rows are there
            {
                return false;
            }
            // What leaves with a deleted history (the contact stays): the reaction mark, the declined app invites, the rows
            // of SPeerLocalStores (joined apps, played clips, photo groups, threads and the agent work that waits), the kept voice recording, my Sent copies
            // that no history names any more (a sweep, off this thread), the kept media of the chat (never throws), and what
            // the arrival guard keeps for this address.
            SReactionFlags.clear(friend.walletAddress?.ToString());
            SAppDeclines.clear(friend.walletAddress?.ToString());
            SPeerLocalStores.forget(friend.walletAddress?.ToString());
            SPIXI.VoIP.VoiceClips.forget(friend.walletAddress?.ToString() ?? "");   // the kept recording too, as the text draft
            scheduleSentSweep();
            ChatMediaStore.deleteChat(friend.walletAddress);
            if (friend.walletAddress != null)
            {
                CoreMessageWriter.arrivals.forgetAddress(friend.walletAddress.ToString());
            }
            UIHelpers.shouldRefreshContacts = true;
            // an OPEN conversation must repaint the emptied history now
            var chat_page = Utils.getChatPage(friend);
            if (chat_page != null)
            {
                chat_page.loadCleared();
                chat_page.pushVoiceRecAsItIs();
            }
            return true;
        }
    }
}
