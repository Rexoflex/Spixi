// P168. LaunchPage, the half that owns an OLD ACCOUNT ON THE DEVICE: a wallet file that did not open (a new phone after a transfer, a lost stored
// password), and Create or Restore on top of it. One question; after a yes the old files go to restore-previous/<stamp>, all or nothing, directly
// before the new wallet file takes the place. No screen opens them again; Delete account removes them.
// What a stop leaves (a killed process, a full disk, a held file): the wallet file is the old one until the last step, so the next start shows
// "Unlock your wallet", and takeBackCutOffReplace puts the contacts, the account file and the avatar back before that.
using IXICore;
using IXICore.Meta;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.IO;
using System.Threading.Tasks;

namespace SPIXI
{
    public partial class LaunchPage
    {
        private const string OldAccountStays = "Nothing was changed. The old account is still on this device. Restart Spixi, then try again.";

        private static bool oldAccountOnDevice => S20GRules.oldAccountOnDevice(Config.spixiUserFolder, Config.walletFile);
        private static string stashFolder => Path.Combine(Config.spixiUserFolder, RestoreStashFolder);

        /** A picture picked for a new account while an old one is on the device. */
        private byte[]? pickedAvatar = null;

        /** The user agreed to put the old account aside for the backup file staged now. Its own flag: the answer to the question about contacts
         *  never permits this. Re-armed when a new file is staged (onSelectFile). */
        private bool oldAccountConfirmed = false;

        private static void takeBackCutOffReplace()
        {
            if (IxianHandler.getWalletList().Count == 0 && RestoreMoves.undoInterrupted(Config.spixiUserFolder, stashFolder, IxianHandler.localStorage.getOwnAvatarPath(false), Config.walletFile))
            {
                Logging.warn("[RESTORE] a replace that was cut off is taken back: the old account is in its place");
            }
        }

        /** The one question. Cancel, Back and a failed alert are the same: nothing changes and the form is free again. The answer comes back on the
         *  main thread, as in confirmReplaceThenRestore. */
        private async void askThenReplace(bool create, Action replace)
        {
            bool yes = false;
            try
            {
                string text = create
                    ? SpixiLocalization._SL("intro-oldaccount-create-text") ?? "If you create a new account, the old one is put aside and Spixi cannot open it again from here. To use the old account later, you need its backup file and password."
                    : SpixiLocalization._SL("intro-oldaccount-restore-text") ?? "If you restore this backup, the old account is put aside and Spixi cannot open it again from here. To use the old account later, you need its backup file and password.";
                string confirm = create ? SpixiLocalization._SL("intro-oldaccount-create-confirm") ?? "Create new" : SpixiLocalization._SL("intro-restore-replace-confirm") ?? "Restore";
                Task<bool> ask = displaySpixiAlert(SpixiLocalization._SL("intro-oldaccount-title") ?? "An account is already on this device", text, confirm, SpixiLocalization._SL("global-dialog-cancel") ?? "Cancel");
                yes = ask != null && await ask;
            }
            catch (Exception ex)
            {
                Logging.warn("[RESTORE] the old account question failed (" + ex.GetType().Name + ")");
            }
            runFencedVerb(create ? "ixian:create:" : "ixian:restore:", () =>
            {
                if (yes && IxianHandler.getWalletList().Count == 0) replace();
                else Utils.sendUiCommand(this, "removeLoadingOverlay");
            });
        }

        private void restoreOverOldAccount(string pass)
        {
            oldAccountConfirmed = true;
            if (!onRestore(pass)) Utils.sendUiCommand(this, "removeLoadingOverlay");
        }

        /** Both ways over an old account that bring one wallet file: `fill` puts it (and the picked avatar) into the scratch folder, then the old files
         *  go aside and it goes in. The scratch folder never holds a file of the old account. `nothingChanged` = false when a file could not go back
         *  to its place (the next launch page goes on with it). */
        private static bool replaceOldAccount(Func<string, bool> fill, out bool nothingChanged)
        {
            string scratch = Path.Combine(Config.spixiUserFolder, "tmp_zip");
            string? fail = null;
            bool done = false;
            try
            {
                if (Directory.Exists(scratch)) Directory.Delete(scratch, true);
                Directory.CreateDirectory(scratch);
                done = fill(scratch) && putInPlace(scratch, true, out fail) == RestoreMoves.Result.Done;
            }
            catch (Exception ex)
            {
                fail = ex.GetType().Name;
            }
            try { Directory.Delete(scratch, true); } catch (Exception) { }
            if (!done) Logging.warn("[RESTORE] the old account was not put aside (" + (fail ?? "no new wallet") + ")");
            nothingChanged = !done && !rollbackIncomplete(fail) && !RestoreMoves.cutOffRemains(Config.spixiUserFolder, stashFolder, Config.walletFile);
            return done;
        }

        private static readonly object walletGate = new object();

        /** The wallet of a new account, one at a time. On a device without an account a file that a failed write left (a full disk) is no old
         *  account: it goes aside, so the next try is an ordinary one. */
        private bool makeWallet(bool replaceOld, string pass, out bool nothingChanged)
        {
            nothingChanged = false;
            lock (walletGate)
            {
                if (IxianHandler.getWalletList().Count > 0) return false;
                if (replaceOld) return replaceWithNewAccount(pass, out nothingChanged);
                bool clean = !oldAccountOnDevice;
                try
                {
                    if (Node.generateWallet(pass)) { BackupPage.forgetDate(); return true; }
                }
                catch (Exception ex)   // Core closes its file outside its own catch: a full disk can throw here
                {
                    Logging.warn("createAccount: the wallet was not made (" + ex.GetType().Name + ")");
                }
                if (clean) putTornFileAside();
                return false;
            }
        }

        private static void putTornFileAside()
        {
            string file = Path.Combine(Config.spixiUserFolder, Config.walletFile);
            try
            {
                if (!File.Exists(file) || IxianHandler.getWalletList().Count > 0) return;
                GC.Collect();   // Core leaves the handle of a failed write open
                GC.WaitForPendingFinalizers();
                string kept = S20GRules.keptFolderPath(Config.spixiUserFolder, DateTime.Now)!;
                Directory.CreateDirectory(kept);
                File.Move(file, Path.Combine(kept, Config.walletFile));
                excludeKeptFromBackup();
            }
            catch (Exception ex)
            {
                Logging.warn("[RESTORE] the file of a create that failed stays in its place (" + ex.GetType().Name + ")");
            }
        }

        /** "Create new". The new wallet is made in the scratch folder and read back from the disk before anything moves. */
        private bool replaceWithNewAccount(string pass, out bool nothingChanged)
        {
            StagedWallet? wallet = null;
            bool done = replaceOldAccount(scratch =>
            {
                wallet = new StagedWallet(Path.Combine(scratch, Config.walletFile));
                if (pickedAvatar != null) File.WriteAllBytes(Path.Combine(scratch, RestoreMoves.OwnAvatarEntry), pickedAvatar);
                return wallet.generateWallet(pass) && new WalletStorage(wallet.filename).verifyWallet(wallet.filename, pass);
            }, out nothingChanged);
            return done && wallet!.installedAt(Path.Combine(Config.spixiUserFolder, Config.walletFile));
        }

        /** Core's wallet, whose file was moved to its place after it was written. */
        private sealed class StagedWallet : WalletStorage
        {
            public StagedWallet(string file) : base(file) { }
            public bool installedAt(string file)
            {
                filename = file;
                try { backup(); } catch (Exception e) { Logging.warn("[RESTORE] Core's side copy was not made (" + e.GetType().Name + ")"); }   // as Core does after a plain create
                SNotificationPrefs.accountDeleted = false;
                return IxianHandler.addWallet(this);
            }
        }

        /** A bare wallet file. The staged file stays until its copy is in place. */
        private bool replaceWithWalletFile(string source_path)
        {
            if (replaceOldAccount(scratch => { File.Copy(source_path, Path.Combine(scratch, Config.walletFile)); return true; }, out bool nothingChanged))
            {
                try { File.Delete(source_path); } catch (Exception) { }
                return true;
            }
            tellNotRestored(nothingChanged);
            return false;
        }

        private void tellNotRestored(bool nothingChanged)
        {
            _ = displaySpixiAlert(SpixiLocalization._SL("intro-oldaccount-title") ?? "An account is already on this device",
                nothingChanged ? SpixiLocalization._SL("intro-oldaccount-failed-text") ?? OldAccountStays
                    : SpixiLocalization._SL("intro-restore-file-writeerror-text") ?? "The file could not be prepared. Check the free space on this device, then try again.",
                SpixiLocalization._SL("global-dialog-ok") ?? "OK");
            Utils.sendUiCommand(this, "removeLoadingOverlay");
        }

        private static bool rollbackIncomplete(string? fail) => fail != null && fail.StartsWith(RestoreMoves.RollbackIncomplete, StringComparison.Ordinal);

        /** The ONE way that an account's files get into their place: an account backup, a bare wallet file or a new account over an old one.
         *  `tmpDirectory` holds what goes in; what is there goes to restore-previous/<stamp>. All or nothing.
         *  A stash left by a killed run is kept FIRST (apply would refuse it, StashBusy), apply parks without deleting, and the stash is renamed only
         *  AFTER Done. A leftover that cannot be kept (a held handle, an unreadable Acc) stays untouched and this run parks into a FRESH stash
         *  (restore-previous/stash-<stamp>). With the switch S20G off the stash is deleted on Done, as before; never one that holds a wallet file. */
        private static RestoreMoves.Result putInPlace(string tmpDirectory, bool replaceOld, out string? moveFail)
        {
            string ownAvatar = IxianHandler.localStorage.getOwnAvatarPath(false);
            string stashDir = stashFolder;
            RestoreMoves.undoInterrupted(Config.spixiUserFolder, stashDir, ownAvatar, Config.walletFile);   // a roll-back that could not finish earlier in this run
            if (RestoreMoves.cutOffRemains(Config.spixiUserFolder, stashDir, Config.walletFile))   // it still cannot: nothing new starts over it
            {
                moveFail = RestoreMoves.RollbackIncomplete;
                return RestoreMoves.Result.Failed;
            }
            var moves = RestoreMoves.plan(tmpDirectory, Config.spixiUserFolder, ownAvatar, Config.walletFile, replaceOld);
            bool keepPrev = SpixiFlags.S20G || replaceOld || File.Exists(Path.Combine(stashDir, Config.walletFile));
            if (keepPrev)
            {
                keepPreviousContacts(stashDir);
                string usual = stashDir;
                stashDir = S20GRules.chooseStash(Config.spixiUserFolder, usual, DateTime.Now);
                if (stashDir != usual)
                {
                    Logging.warn("[RESTORE] an earlier restore stash could not be kept; this restore parks into a fresh one");
                }
            }
            var moveResult = RestoreMoves.apply(moves, stashDir, keepPrev, out moveFail);
            if (keepPrev)
            {
                excludeKeptFromBackup();   // a fresh stash lives in restore-previous/ too
                if (moveResult == RestoreMoves.Result.Done) keepPreviousContacts(stashDir);   // a failure here never fails the restore
            }
            if (moveResult == RestoreMoves.Result.Done) BackupPage.forgetDate();   // a date that is there is not of this account
            return moveResult;
        }
    }
}
