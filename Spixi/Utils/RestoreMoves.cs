// THE FILE MOVES OF AN ACCOUNT RESTORE, ALL OR NOTHING. A restore ends with everything moved or with nothing changed; when a step back fails too, it
// ends with Failed / "RollbackIncomplete", and the stash is kept.
//   1. plan()  — the targets (Acc tree, account.ixi, the own avatar, wallet.ixi) from the folder of the unpacked backup.
//   2. apply() — first it checks everything. A wallet file that is there is a CONFLICT: nothing is touched, and the caller says that an account
//      exists already. Every other old target is PARKED in a stash folder, not deleted, so that a failure can put it back. Then the moves run in
//      order; an error moves everything back in reverse order.
// The own avatar comes ONLY from the entry `own_avatar.jpg`, where BackupPage packs it. The `avatar.jpg` of an older backup can be of another account
// and is never read: Core gives the own avatar to other people.
// An entry that is NOT in the backup still parks its old target: the restored account must not inherit the Acc, the account.ixi or the avatar of
// another one. The check asks for the KIND too: a file for a file, a folder for a folder ("BadEntry").
// THE STASH. After a failure it is deleted only when every step back worked. The wipe of the account deletes a kept one; a later restore deletes it
// only without keepStash.
// Done means "the files are in place" and nothing more: what the caller does after it is not taken back by this class
// (LaunchPage.restoreAccountFile). With keepStash (the switch S20G) a restore NEVER deletes the contact list that it replaces: apply() deletes only
// an EMPTY stash, and after Done the caller renames a full one to `restore-previous/<yyyyMMdd-HHmmss>` in the user folder (keepPrevious). The parked
// entries keep their own names there, so that the list can be put back by hand. The wipe of the account deletes these folders
// (S20GRules.keptFolders).
// All kept lists have ONE fixed parent, `restore-previous/`: the backup rules of Android, iOS and Mac leave out that one folder (Android's rules know
// no wildcards). A stash from before that cannot be kept (a file in use, a folder that cannot be read) does not stop the restore:
// S20GRules.chooseStash gives a new one in that folder.
// THE WALLET FILE is replaced only when the caller has ASKED the user (plan replaceWallet); for every other caller it is a conflict. The old file is
// COPIED whole into the stash before anything moves, and the new one takes its place LAST, by one rename: at every moment wallet.ixi is the old file
// or the new one, and until the rename nothing is final. A run that ended before that rename is taken back at the next start page (undoInterrupted).
// Nothing here deletes the old wallet.
// System.IO only, no MAUI and no Core: the tests run it on a real folder (scripts/csh/S15RestoreTests.cs).
// The caller logs the TYPE of an exception only: a path holds the address.
using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;

namespace SPIXI
{
    public static class RestoreMoves
    {
        public enum Result { Done, WalletConflict, Failed }
        /** The start of failType for a move back that could not finish (then "/" and the type of the cause). */
        public const string RollbackIncomplete = "RollbackIncomplete";

        public sealed class Item
        {
            public string src = "";
            public string dst = "";
            public bool dir;          // a directory tree (Acc), not a file
            public bool required;     // missing in the backup = the restore cannot run (wallet.ixi)
            public bool neverClear;   // an existing target is a conflict, never parked (wallet.ixi)
            public bool swap;         // the user agreed to replace it (wallet.ixi): copied into the stash first, replaced last. The last item of the plan
        }

        /** The entry of the backup with the REAL own avatar. The entry `avatar.jpg` of an older backup is never read. */
        public const string OwnAvatarEntry = "own_avatar.jpg";

        /** The moves for one unpacked account backup. `ownAvatarDest` is where the app READS the own avatar (Core:
         * LocalStorage.getOwnAvatarPath(false) =
         *  <user>/html/Avatars/avatar.jpg), NOT the root of the user folder: nothing reads an avatar there. */
        public static List<Item> plan(string tmpDir, string userFolder, string ownAvatarDest, string walletFileName, bool replaceWallet = false)
        {
            var items = new List<Item>
            {
                new Item { src = Path.Combine(tmpDir, "Acc"), dst = Path.Combine(userFolder, "Acc"), dir = true },
                new Item { src = Path.Combine(tmpDir, "account.ixi"), dst = Path.Combine(userFolder, "account.ixi") },
                new Item { src = Path.Combine(tmpDir, OwnAvatarEntry), dst = ownAvatarDest },   // never the entry "avatar.jpg"
                new Item { src = Path.Combine(tmpDir, walletFileName), dst = Path.Combine(userFolder, walletFileName), required = true, neverClear = true },
            };
            if (replaceWallet)
            {
                Item wallet = items[items.Count - 1];
                wallet.neverClear = false;
                wallet.swap = true;
                // the side file of a password change that was cut off belongs to the OLD account: it goes aside with it (no src: a backup never brings one)
                items.Insert(items.Count - 1, new Item { dst = WalletPassChange.sideFile(Path.Combine(userFolder, walletFileName)) });
                // and so do Core's own copies of its wallet file (none is ever taken out of `tmpDir`; undoInterrupted has them there, in the stash)
                foreach (string? name in walletCopies(userFolder, walletFileName).Concat(walletCopies(tmpDir, walletFileName)).Select(Path.GetFileName).Distinct(StringComparer.OrdinalIgnoreCase))
                {
                    items.Insert(items.Count - 1, new Item { dst = Path.Combine(userFolder, name!) });
                }
            }
            return items;
        }

        /** The whole copies that Core's `WalletStorage.backup` makes beside a wallet file: `<wallet file>.<first letters of the address>.bak`. Files of
         *  this one folder only. Throws when the folder cannot be read. */
        public static string[] walletCopies(string folder, string walletFileName)
            => Directory.Exists(folder) ? Directory.GetFiles(folder, walletFileName + ".*.bak") : Array.Empty<string>();

        static bool present(string path) => File.Exists(path) || Directory.Exists(path);

        static void movePath(string from, string to, bool dir)
        {
            string? parent = Path.GetDirectoryName(to);
            if (!string.IsNullOrEmpty(parent)) Directory.CreateDirectory(parent);
            if (dir) Directory.Move(from, to);
            else if (Directory.Exists(from)) Directory.Move(from, to);   // a parked target may be a folder where a file belongs
            else File.Move(from, to);
        }

        /** A whole copy on the disk (flushed, read back and compared), or a throw. */
        internal static byte[] copyWhole(string from, string to)
        {
            byte[] data = File.ReadAllBytes(from);
            using (var f = new FileStream(to, FileMode.Create, FileAccess.Write))
            {
                f.Write(data, 0, data.Length);
                f.Flush(true);
            }
            if (!holds(to, data)) throw new IOException("the copy is not whole");
            return data;
        }

        /** What another writer left in this file goes from the system's cache to the disk. Throws when it cannot. */
        internal static void flushFile(string file)
        {
            using (var f = new FileStream(file, FileMode.Open, FileAccess.ReadWrite)) f.Flush(true);
        }

        /** In a stash that holds a wallet file: `Settled` = the replace is finished, or was taken back: undoInterrupted has nothing to do here
         *  (the bytes do not say it: a backup of the same account brings the same wallet file) · `Absent` + a name = the old account had no
         *  such file. */
        const string Settled = "settled", Absent = "absent-";
        static void settle(string stash)
        {
            try { File.WriteAllBytes(Path.Combine(stash, Settled), Array.Empty<byte>()); } catch (Exception) { }
        }

        static bool holds(string file, byte[] data) => File.Exists(file) && File.ReadAllBytes(file).AsSpan().SequenceEqual(data);

        /** Test seam: called before each move with the move's index; a throw here is an injected IO failure. */
        internal static Action<int>? beforeMove = null;

        /** All or nothing. `failType` = the exception type name on Failed (for a type-only log line), else null. */
        public static Result apply(IReadOnlyList<Item> items, string stashDir, out string? failType)
            => apply(items, stashDir, false, out failType);

        /** The failType when keepStash finds a stash that is NOT EMPTY before it starts (left by a run that ended early, or by a keepPrevious that
         *  failed). Nothing is touched: that stash can be the only copy of an earlier contact list. */
        public const string StashBusy = "StashBusy";

        /** `keepStash` = what was parked is never deleted: on Done the stash is deleted only when it is EMPTY (the caller renames a full one,
         *  keepPrevious), a full stash at the start is not touched (StashBusy), and the parked entries keep their own file names. false = the stash
         *  is deleted on Done. */
        public static Result apply(IReadOnlyList<Item> items, string stashDir, bool keepStash, out string? failType)
        {
            failType = null;
            foreach (var it in items) keepStash |= it.swap;   // a stash that takes a wallet file is never deleted with what is in it
            // ── preflight: nothing is touched before every check passed ──
            foreach (var it in items)
            {
                if (it.required && !present(it.src)) { failType = "MissingEntry"; return Result.Failed; }
                // a folder never goes into the place of a file, nor a file into the place of a folder
                if (present(it.src) && (it.dir ? !Directory.Exists(it.src) : !File.Exists(it.src))) { failType = "BadEntry"; return Result.Failed; }
                if (it.neverClear && present(it.dst)) return Result.WalletConflict;
            }
            if (keepStash)
            {
                bool busy;
                try { busy = Directory.Exists(stashDir) && !isEmptyDir(stashDir); } catch (Exception) { busy = true; }   // unreadable = keep it
                if (busy) { failType = StashBusy; return Result.Failed; }
            }
            var parked = new List<(string from, string to)>();   // dst → stash
            var moved = new List<(string from, string to, bool dir)>();   // src → dst
            var absent = new List<string>();   // the marks of the slots that the old account left empty
            string? copy = null;   // the old wallet file's copy in the stash
            byte[]? old = null;   // what it holds; null = the copy itself failed
            try
            {
                if (Directory.Exists(stashDir)) Directory.Delete(stashDir, !keepStash);   // left by a run that ended early. With keepStash only an EMPTY one can be here (the check above): never recursive
                Directory.CreateDirectory(stashDir);
                int last = items.Count - 1;
                if (last >= 0 && items[last].swap) flushFile(items[last].src);
                if (last >= 0 && items[last].swap && File.Exists(items[last].dst))
                {
                    copy = Path.Combine(stashDir, parkName(items, last));
                    old = copyWhole(items[last].dst, copy);   // before anything moves: undoInterrupted knows a cut-off run by it
                }
                for (int i = 0; i < items.Count; i++)
                {
                    var it = items[i];
                    beforeMove?.Invoke(i);
                    if (i == last && copy != null)
                    {
                        File.Move(it.src, it.dst, true);   // one rename, and the last step: the old wallet until here, the new one from here
                        settle(stashDir);
                        continue;
                    }
                    if (present(it.dst))   // parked also when this backup has no such entry
                    {
                        string park = Path.Combine(stashDir, keepStash ? parkName(items, i) : i.ToString());
                        movePath(it.dst, park, Directory.Exists(it.dst));
                        parked.Add((it.dst, park));
                    }
                    else if (copy != null && present(it.src))
                    {
                        absent.Add(Path.Combine(stashDir, Absent + parkName(items, i)));
                        File.WriteAllBytes(absent[absent.Count - 1], Array.Empty<byte>());
                    }
                    if (!present(it.src)) continue;   // optional entry not in this backup (no avatar, no Acc): the slot stays empty
                    movePath(it.src, it.dst, it.dir);
                    moved.Add((it.src, it.dst, it.dir));
                }
            }
            catch (Exception e)
            {
                failType = e.GetType().Name;
                // Back: first what was moved, in reverse order, then what was parked. Each step back counts.
                bool allUndone = true;
                for (int i = moved.Count - 1; i >= 0; i--)
                {
                    try { movePath(moved[i].to, moved[i].from, moved[i].dir || Directory.Exists(moved[i].to)); } catch (Exception) { allUndone = false; }
                }
                for (int i = parked.Count - 1; i >= 0; i--)
                {
                    try { movePath(parked[i].to, parked[i].from, Directory.Exists(parked[i].to)); } catch (Exception) { allUndone = false; }
                }
                if (!allUndone)
                {
                    failType = RollbackIncomplete + "/" + e.GetType().Name;   // the stash KEEPS what could not go back, so this is not "rolled back"; the type of the cause stays in the word
                    return Result.Failed;
                }
                // the wallet file was never touched (its rename is the last step): its copy goes when the file still holds the same bytes
                foreach (string mark in absent) { try { File.Delete(mark); } catch (Exception) { } }
                try { if (copy != null && (old == null || holds(items[items.Count - 1].dst, old))) File.Delete(copy); } catch (Exception) { }
                // Every step back worked, so the stash is empty. With keepStash only an EMPTY one is deleted.
                try { if (Directory.Exists(stashDir)) Directory.Delete(stashDir, !keepStash); } catch (Exception) { }
                return Result.Failed;
            }
            if (keepStash)
            {
                // What was parked is the contact list of before: the caller keeps it (keepPrevious).
                try { if (isEmptyDir(stashDir)) Directory.Delete(stashDir, false); } catch (Exception) { }
                return Result.Done;
            }
            try { Directory.Delete(stashDir, true); } catch (Exception) { }   // the parked stale targets are gone for good now
            return Result.Done;
        }

        /** A replace that was cut off (the process was killed, or a roll-back could not finish) before the wallet file was replaced is
         *  taken back: true = something went back. The mark is the stash's wallet copy that still EQUALS the live wallet file, in a stash
         *  that is not settled. What is in the way (a part of the new account) goes into the stash as `new-<name>`. Run it only while no
         *  wallet is loaded. Never throws; a second run goes on where the first one stopped. */
        public static bool undoInterrupted(string userFolder, string usualStash, string ownAvatarDest, string walletFileName)
        {
            bool any = false;
            try
            {
                foreach (string stash in cutOffStashes(userFolder, usualStash, walletFileName))
                {
                    foreach (Item it in plan(stash, userFolder, ownAvatarDest, walletFileName, true))
                    {
                        string name = Path.GetFileName(it.dst), parked = Path.Combine(stash, name), mark = Path.Combine(stash, Absent + name);
                        bool back = present(parked);
                        if (it.swap || (!back && !File.Exists(mark))) continue;
                        if (Directory.Exists(it.dst) && isEmptyDir(it.dst)) Directory.Delete(it.dst, false);   // Core makes an empty Acc at each start
                        if (present(it.dst)) movePath(it.dst, S20GRules.freeName(Path.Combine(stash, "new-" + name))!, Directory.Exists(it.dst));
                        if (back) movePath(parked, it.dst, Directory.Exists(parked));
                        else File.Delete(mark);
                        any = true;
                    }
                    settle(stash);   // what the account gets from now on is its own
                }
            }
            catch (Exception)
            {
            }
            return any;
        }

        /** One at a time: a stash that cannot be read stops only the ones after it. */
        static IEnumerable<string> cutOffStashes(string userFolder, string usualStash, string walletFileName)
        {
            string live = Path.Combine(userFolder, walletFileName);
            var stashes = S20GRules.keptFolders(userFolder).FindAll(d => S20GRules.isFreshStashName(Path.GetFileName(d)));
            stashes.Insert(0, usualStash);
            foreach (string stash in stashes)
            {
                string copy = Path.Combine(stash, walletFileName);
                if (File.Exists(live) && File.Exists(copy) && !File.Exists(Path.Combine(stash, Settled)) && holds(live, File.ReadAllBytes(copy))) yield return stash;
            }
        }

        /** A cut-off replace that undoInterrupted could not finish (a held file): its stash holds things of the account in place, so no other
         *  replace may start and no one may rename it. A file that cannot be read counts as one. */
        public static bool cutOffRemains(string userFolder, string usualStash, string walletFileName)
        {
            try
            {
                foreach (string _ in cutOffStashes(userFolder, usualStash, walletFileName)) return true;
                return false;
            }
            catch (Exception)
            {
                return true;
            }
        }

        static bool isEmptyDir(string dir)
        {
            using (var e = Directory.EnumerateFileSystemEntries(dir).GetEnumerator()) return !e.MoveNext();
        }

        /** A parked entry keeps the name of its target (Acc, account.ixi, avatar.jpg), so that a kept list can be read and put back by hand; the
         *  number of the slot when two targets have the same name. */
        static string parkName(IReadOnlyList<Item> items, int i)
        {
            string name = Path.GetFileName(items[i].dst);
            if (string.IsNullOrEmpty(name)) return i.ToString();
            for (int k = 0; k < items.Count; k++)
            {
                if (k != i && string.Equals(Path.GetFileName(items[k].dst), name, StringComparison.OrdinalIgnoreCase)) return i.ToString();
            }
            return name;
        }

        /** Keeps the contact list of before. No stash → null. An EMPTY stash is deleted → null. Else the stash is RENAMED to S20GRules.keptFolderPath
         *  (restore-previous/<stamp>), and that path comes back, with `contacts` = the contact folders in its Acc. An error of the disk throws: the
         *  caller logs the type, and the stash stays where it is. Run it AFTER Done of apply, and before an apply for a stash that is still there
         *  from an earlier run. */
        public static string? keepPrevious(string stashDir, string userFolder, DateTime now, out int contacts)
        {
            contacts = 0;
            if (!Directory.Exists(stashDir)) return null;
            if (isEmptyDir(stashDir)) { Directory.Delete(stashDir, false); return null; }
            string? kept = S20GRules.keptFolderPath(userFolder, now);
            if (kept == null) throw new IOException("no free name for the kept contact list");
            string acc = Path.Combine(stashDir, "Acc");
            if (Directory.Exists(acc)) contacts = Directory.GetDirectories(acc).Length;
            Directory.CreateDirectory(Path.Combine(userFolder, S20GRules.KeptParent));   // the one fixed parent
            Directory.Move(stashDir, kept);
            return kept;
        }
    }

    /** The rules for the kept contact lists (the switch S20G) and for an account that is on the device already. In this file, so that the tests
     *  compile them together with RestoreMoves (scripts/csh/S20GRestoreTests.cs). */
    public static class S20GRules
    {
        /** The ONE fixed parent of every kept contact list, in the user folder. It is left out of the cloud backup and the device transfer of Android
         *  (backup_rules.xml, data_extraction_rules.xml) and of the iOS and Mac backup (LaunchPage.excludeKeptFromBackup). The wipe of the account
         *  deletes what is in it. */
        public const string KeptParent = "restore-previous";
        /** The start of the name of a new stash inside KeptParent (chooseStash). */
        public const string FreshStashPrefix = "stash-";
        const int MaxSuffix = 99;

        /** `[FLAGS] s20g=<0|1>` — fixed words, logged once per start (SpixiFlags.init). */
        public static string flagLine(bool on) => "[FLAGS] s20g=" + (on ? "1" : "0");

        /** The open of the Account page first closes the open chat (HomePage.onSettings): a chat that lies under the Account page must not count as
         *  seen. Switch off = the chat stays under it. */
        public static bool closeChatOnAccount(bool flagOn) => flagOn;

        /** An account that is not opened is on this device: a wallet file (or a folder of that name), or the side file of a password
         *  change. The caller asks the user before it puts anything in its place. */
        public static bool oldAccountOnDevice(string userFolder, string walletFileName)
        {
            string wallet = Path.Combine(userFolder, walletFileName);
            return File.Exists(wallet) || Directory.Exists(wallet) || File.Exists(WalletPassChange.sideFile(wallet));
        }

        /** For the tests: called first inside the try of needsReplaceConfirm; an exception here stands for a folder that cannot be read. */
        internal static Action<string>? beforeProbe = null;

        /** Ask the user before a restore replaces contacts? Yes when the user folder has an `Acc` with at least one contact folder, or an
         *  `account.ixi`; the caller tests that no wallet is LOADED. No while a wallet FILE is on the disk: the question about the old account stands
         *  for both then (oldAccountOnDevice). A folder that cannot be read = yes: to ask is the safe side. */
        public static bool needsReplaceConfirm(string userFolder, string walletFileName)
        {
            try
            {
                beforeProbe?.Invoke(userFolder);
                if (oldAccountOnDevice(userFolder, walletFileName)) return false;   // the question about the old account stands for both
                if (File.Exists(Path.Combine(userFolder, "account.ixi"))) return true;
                string acc = Path.Combine(userFolder, "Acc");
                if (!Directory.Exists(acc)) return false;
                using (var e = Directory.EnumerateDirectories(acc).GetEnumerator()) return e.MoveNext();
            }
            catch (Exception)
            {
                return true;
            }
        }

        static string stamp(DateTime now) => now.ToString("yyyyMMdd-HHmmss", CultureInfo.InvariantCulture);

        /** `<stem>`, then `<stem>-2` … `-99` while taken; null when all are taken. */
        internal static string? freeName(string stem)
        {
            if (!File.Exists(stem) && !Directory.Exists(stem)) return stem;
            for (int n = 2; n <= MaxSuffix; n++)
            {
                string p = stem + "-" + n.ToString(CultureInfo.InvariantCulture);
                if (!File.Exists(p) && !Directory.Exists(p)) return p;
            }
            return null;
        }

        /** `restore-previous/<yyyyMMdd-HHmmss>` (local time, invariant digits), then `-2` … `-99` while taken; null when
         *  all are taken. */
        public static string? keptFolderPath(string userFolder, DateTime now)
            => freeName(Path.Combine(userFolder, KeptParent, stamp(now)));

        /** `restore-previous/stash-<yyyyMMdd-HHmmss>[-n]`: a new stash with a name of its own; null when all are taken. */
        public static string? freshStashPath(string userFolder, DateTime now)
            => freeName(Path.Combine(userFolder, KeptParent, FreshStashPrefix + stamp(now)));

        /** The stash for this restore: the usual one when it is not there or EMPTY; a new one when something is still in it or it cannot be read, so
         *  that what is in it is never touched and the restore can still run. Only when no new name is free the usual one comes back, and apply then
         *  refuses it (StashBusy). */
        public static string chooseStash(string userFolder, string usualStash, DateTime now)
        {
            try
            {
                if (!Directory.Exists(usualStash)) return usualStash;
                using (var e = Directory.EnumerateFileSystemEntries(usualStash).GetEnumerator()) { if (!e.MoveNext()) return usualStash; }
            }
            catch (Exception)
            {
            }
            return freshStashPath(userFolder, now) ?? usualStash;
        }

        /** `<8 digits>-<6 digits>` + an optional `-<2..99>`, ASCII digits only. */
        static bool isStampName(string t)
        {
            if (t.Length < 15 || t[8] != '-') return false;
            for (int i = 0; i < 15; i++) { if (i != 8 && (t[i] < '0' || t[i] > '9')) return false; }
            if (t.Length == 15) return true;
            if (t[15] != '-' || t.Length > 18 || t.Length < 17) return false;
            for (int i = 16; i < t.Length; i++) { if (t[i] < '0' || t[i] > '9') return false; }
            int n = int.Parse(t.Substring(16), CultureInfo.InvariantCulture);
            return n >= 2 && n <= MaxSuffix && t[16] != '0';
        }

        /** Exactly a name keptFolderPath makes inside KeptParent: 8 + 6 ASCII digits, an optional `-<2..99>`. */
        public static bool isKeptFolderName(string? name) => name != null && isStampName(name);

        /** Exactly a name freshStashPath makes inside KeptParent: `stash-` + a kept-folder name. */
        public static bool isFreshStashName(string? name)
            => name != null && name.StartsWith(FreshStashPrefix, StringComparison.Ordinal) && isStampName(name.Substring(FreshStashPrefix.Length));

        /** Every kept contact list and every new stash in restore-previous/, for the wipe of the account. Exact names only. Never throws. */
        public static List<string> keptFolders(string userFolder)
        {
            var list = new List<string>();
            try
            {
                string parent = Path.Combine(userFolder, KeptParent);
                if (!Directory.Exists(parent)) return list;
                foreach (string d in Directory.EnumerateDirectories(parent))
                {
                    string name = Path.GetFileName(d);
                    if (isKeptFolderName(name) || isFreshStashName(name)) list.Add(d);
                }
            }
            catch (Exception)
            {
            }
            return list;
        }
    }
}
