// P168. A change of the wallet password that ends in one of two states: the file on the disk opens with the NEW password, or
// the file is what it was and opens with the OLD one. Core's writeWallet sets its password in memory first and then writes over the
// file, so neither its memory nor a file that is there says that the write went well: the bool is read, and the file is opened again.
//   1. a whole copy of the wallet file beside it (`wallet.ixi.before-change`); no copy (a full disk) = refused, nothing changed;
//   2. the write; 3. the file on the disk opens with the new password → the copy goes → Changed (the caller stores the password then);
//   4. else: the old password back in the wallet's memory, the copy back in the file's place.
// A copy that a killed run left is no trap: the retry view opens the account with either password (takeBack), a later change starts from
// the file that opens, a create or a restore puts it aside with the old account, and Delete account removes it.
// Pure System.IO and two calls that the caller gives, so the harness runs it (scripts/csh/RevFix3Tests.cs). No password and no
// path goes into `why`: a step word and an exception type.
using System;
using System.IO;
using System.Threading;

namespace SPIXI
{
    public static class WalletPassChange
    {
        public static string sideFile(string walletFile) => walletFile + ".before-change";

        /** `write` = Core's writeWallet of the loaded wallet; `opens` = a NEW wallet object reads this file with this password. */
        public static bool run(string walletFile, string oldPass, string newPass, Func<string, bool> write, Func<string, string, bool> opens, out string? why)
        {
            string side = sideFile(walletFile);
            why = null;
            try
            {
                if (File.Exists(side) && !tryOpen(opens, walletFile, oldPass))   // an earlier copy may be the only whole file: it goes back, or nothing is touched
                {
                    if (!tryOpen(opens, side, oldPass)) { why = "leftover"; return false; }
                    File.Move(side, walletFile, true);
                }
                try { RestoreMoves.copyWhole(walletFile, side); }
                catch (Exception) { drop(walletFile); throw; }
            }
            catch (Exception e)
            {
                why = "copy/" + e.GetType().Name;
                return false;
            }
            try
            {
                if (!write(newPass)) why = "write";
                else if (!tryOpen(opens, walletFile, newPass)) why = "check";
                else RestoreMoves.flushFile(walletFile);   // the copy is on the disk; the new file must be too before the copy goes
            }
            catch (Exception e)
            {
                why = "write/" + e.GetType().Name;
            }
            if (why == null)
            {
                drop(walletFile);
                return true;
            }
            try { write(oldPass); } catch (Exception) { }   // the memory has the old password again, also when this write fails
            for (int i = 0; i < 5; i++)
            {
                try
                {
                    GC.Collect();   // a write that failed leaves its file handle open in Core: Windows refuses the move until it is gone
                    GC.WaitForPendingFinalizers();
                    File.Move(side, walletFile, true);
                    return false;
                }
                catch (Exception)
                {
                    Thread.Sleep(50 * (i + 1));
                }
            }
            why += "/PutBackFailed";
            if (tryOpen(opens, walletFile, oldPass)) drop(walletFile);   // else the copy stays: it is the whole file
            return false;
        }

        /** The retry view: the wallet file does not open with this password. true = the copy of a cut-off change does, and it is the wallet
         *  file again. */
        public static bool takeBack(string walletFile, string pass, Func<string, string, bool> opens)
        {
            string side = sideFile(walletFile);
            if (!File.Exists(side) || !tryOpen(opens, side, pass)) return false;
            try
            {
                File.Move(side, walletFile, true);
                return true;
            }
            catch (Exception)
            {
                return false;
            }
        }

        /** The copy goes. Call it only when the wallet file itself opened. Never throws. */
        public static void drop(string walletFile)
        {
            try { File.Delete(sideFile(walletFile)); } catch (Exception) { }
        }

        static bool tryOpen(Func<string, string, bool> opens, string file, string pass)
        {
            try { return opens(file, pass); } catch (Exception) { return false; }
        }
    }
}
