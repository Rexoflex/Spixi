// P170. What the system backup of an iPhone and a Mac leaves out: the names of the Android list (Platforms/Android/Resources/xml/backup_rules.xml; a test
// compares the two), relative to Config.spixiUserFolder. Not here, so in the backup: wallet.ixi and its side copies, Acc, account.ixi, html (the own
// picture), peers.ixi. The two other rules of Android (the WebView storage, the preferences) are no paths of this folder.
using System;
using System.Collections.Generic;
using System.IO;

namespace SPIXI
{
    public static class SystemBackupList
    {
        public static readonly string[] LeftOut =
        {
            "Chats", "MsgQueue", "Downloads", "Voice", "Sent", "tmp", "tmp_zip", "tmp_restore_prev", "restore-previous",
            "headers", "testnet-headers", "activity", "testnet-activity",
            "ixian.log", "ixian.0.log", "ixian.1.log", "ixian.2.log", "ixian.3.log", "ixian.4.log", "ixian.5.log",
            "ixian.log.tmp", "spixi.log.zip", "spixi-log.txt", "spixi-log.zip", "localonly.json", "localonly.json.tmp",
        };

        /** Calls `leaveOut` for each name that is there; the names that failed. Never throws. */
        public static List<string> apply(string userFolder, Func<string, bool> leaveOut)
        {
            var failed = new List<string>();
            foreach (string name in LeftOut)
            {
                try
                {
                    string path = Path.Combine(userFolder, name);
                    if ((Directory.Exists(path) || File.Exists(path)) && !leaveOut(path)) failed.Add(name);
                }
                catch (Exception)
                {
                    failed.Add(name);
                }
            }
            return failed;
        }

#if IOS || MACCATALYST
        /** At each start, after the app is made. A name that is made later gets its mark at the next start. */
        public static void applyApple()
        {
            foreach (string name in apply(SPIXI.Meta.Config.spixiUserFolder, path =>
            {
                using var url = Foundation.NSUrl.FromFilename(path);
                return url.SetResource(Foundation.NSUrl.IsExcludedFromBackupKey, Foundation.NSNumber.FromBoolean(true), out Foundation.NSError _);
            }))
            {
                IXICore.Meta.Logging.warn("system backup: could not leave out " + name);
            }
        }
#endif
    }
}
