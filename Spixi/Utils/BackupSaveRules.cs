// P170. Is the backup saved? The pure half: what an answer of the platform leads to, the copy into the document that Android's picker made, the saves
// that wait for their picker, and the stored date. The rule over all of it: a date is stored only when the app wrote the whole file itself, or when the
// user said so because the app could not know. No MAUI and no Android type, so the harness runs it (scripts/csh/RevFix10Tests.cs).
using System;
using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;

namespace SPIXI
{
    public static class BackupSaveRules
    {
        /** Beside SaveOk (the app saw the whole file written), SaveCancel and SaveFail of S11MediaRules: another app or a system sheet took the file. */
        public const string Unknown = "unknown";

        /** SaveFail, and a file of before at that place is gone (or the provider did not say if there was one): it can have been the backup that the stored date speaks of. */
        public const string Lost = "lost";

        public enum Then { Nothing, Stamp, Ask, Alert, AlertAndForget }

        /** Any other word asks: it never stores a date by itself. */
        public static Then after(string? answer) => answer == S11MediaRules.SaveOk ? Then.Stamp
            : answer == S11MediaRules.SaveCancel ? Then.Nothing
            : answer == S11MediaRules.SaveFail ? Then.Alert
            : answer == Lost ? Then.AlertAndForget : Then.Ask;

        /** The whole backup into the document at the place that the user picked. SaveOk = the document took every byte and closed with no error. After a
         *  failure the document is removed when it is empty or holds a part of the backup; a file from before that was not opened stays. A provider can
         *  refuse the removal: no error then. "wt" cuts an older, longer file; a provider that does not know it gets "w" only for an empty document. */
        public static string copy(Func<byte[]?> source, Func<string, Stream?> open, Func<long> size, Action remove, out string why)
        {
            bool opened = false, older = true;   // not known = there can have been one
            why = "";
            try { older = size() != 0; } catch (Exception) { }
            try
            {
                byte[]? data = source();
                if (data == null || data.Length == 0) throw new FileNotFoundException();
                Stream? to;
                try { to = open("wt"); }
                catch (Exception) when (size() <= 0) { to = open("w"); }
                using (to)
                {
                    if (to == null) throw new IOException();
                    opened = true;
                    to.Write(data, 0, data.Length);
                    to.Flush();
                }
                return S11MediaRules.SaveOk;
            }
            catch (Exception e)
            {
                why = e.GetType().Name;
            }
            bool lost = opened && older;
            try
            {
                long now = opened ? 0 : size();
                lost |= older && now == 0;
                if (now == 0) remove();
            }
            catch (Exception) { }
            return lost ? Lost : S11MediaRules.SaveFail;
        }

        /** One save that waits for the picker. `data` = the account backup as it was made; null = the wallet file, read when the place is known. */
        public sealed class Save
        {
            public byte[]? data;
            public readonly TaskCompletionSource<string> end = new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously);
        }

        /* The request code names the save, so the answer of one picker is never read as the answer of another one, and a process that was ended meanwhile
         * still knows from the code which backup it was: even = the account backup, odd = the wallet file. Main thread only. */
        private const int FirstCode = 2000, Codes = 1000;
        private static readonly Dictionary<int, Save> waiting = new Dictionary<int, Save>();
        private static int made = Random.Shared.Next(Codes / 2);   // so a picker of a process that was ended hardly ever meets the code of a new save

        public static bool isSave(int code) => code >= FirstCode && code < FirstCode + Codes;
        public static bool isWalletFile(int code) => isSave(code) && code % 2 == 1;

        public static int begin(byte[]? data, out Save save)
        {
            int code = FirstCode + 2 * (made++ % (Codes / 2)) + (data == null ? 1 : 0);
            waiting[code] = save = new Save { data = data };
            return code;
        }

        /** null = the app was ended while the picker was open. */
        public static Save? take(int code) => waiting.Remove(code, out Save? save) ? save : null;

        /** The date with the account it belongs to, so that no other account can show it. */
        public static string stamp(long seconds, string account) => account == "" ? seconds.ToString() : seconds + " " + account;

        /** 0 = none, or the date of another account. A date with no account is one of an older version (or of a save that ended before the wallet was open). */
        public static long dateOf(string? stored, string account)
        {
            string[] parts = (stored ?? "").Split(' ');
            return long.TryParse(parts[0], out long seconds) && seconds > 0 && (parts.Length == 1 || parts[1] == account) ? seconds : 0;
        }
    }
}
