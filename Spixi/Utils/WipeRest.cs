using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;

namespace SPIXI;

/* Delete account, the files beside the wallet file (`namedFiles`, `walletCopies`): in the user folder only, by a fixed name or by the one pattern of Core's
 * copies; a file that cannot be deleted stops no other one.
 * And the copies in the app's cache (Android). MAUI's file picker copies each picked file to <cache>/<PickerFolder>/<guid>/<name>
 * (dotnet/maui 10.0.71, FileSystemUtils.android.cs, EssentialsFolderHash); Share copies to <cache>/share/<random>/<name> (SFileOperations).
 * Two fixed names, below the cache folder that the system gives the app; never the cache folder itself, never through a link.
 * One thing stays for an hour: a BACKUP that was just shared. The app that takes it can read it late, and after Delete account it can be the
 * only one; the sweep of the share folder takes it at a later start (SFileOperations.sweepShareFolder, the same hour).
 * Pure but for the file system (tests: scripts/csh/RevFix12Tests.cs, on real folders). */
public static class WipeRest
{
    public const string PickerFolder = "2203693cc04e0be7f4f024d5f9499e13";
    private const int BackupKeepMinutes = 60;

    public static readonly string[] CacheFolders = { PickerFolder, SafetyRules.ShareFolderName };

    /** What stands beside the wallet file under a fixed name: what a restore or a password change left, and the last account backup. */
    public static void namedFiles(string userFolder, string walletFile, Action<string> failed)
        => files(new[] { "avatar.jpg", "spixi.account.backup.ixi", walletFile + ".tmp", walletFile + ".tmp.zip", WalletPassChange.sideFile(walletFile) }
            .Select(name => Path.Combine(userFolder, name)), failed);

    /** Core's whole copies of the wallet file, of each account that was on this device. Only when the wallet file itself is gone: while it is there
     *  (its delete failed) none of them goes. */
    public static void walletCopies(string userFolder, string walletFile, Action<string> failed)
    {
        string[] copies = Array.Empty<string>();
        attempt(() => { if (!File.Exists(Path.Combine(userFolder, walletFile))) copies = RestoreMoves.walletCopies(userFolder, walletFile); }, failed);
        files(copies, failed);
    }

    /** Test seam: a throw here is a file that another program holds. */
    internal static Action<string>? beforeDelete = null;

    private static void files(IEnumerable<string> paths, Action<string> failed)
    {
        foreach (string path in paths) attempt(() =>
        {
            if (!File.Exists(path)) return;
            beforeDelete?.Invoke(path);
            File.Delete(path);
        }, failed);
    }

    private static void attempt(Action step, Action<string> failed)
    {
        try { step(); } catch (Exception e) { failed(e.GetType().Name); }
    }

    /** Empties the two folders below `cacheDir`; `failed` hears the TYPE of an exception. Never throws. */
    public static void cacheCopies(string? cacheDir, Action<string> failed)
    {
        if (string.IsNullOrEmpty(cacheDir) || !Path.IsPathRooted(cacheDir)) return;
        foreach (string name in CacheFolders)
        {
            FileSystemInfo[] entries = Array.Empty<FileSystemInfo>();
            attempt(() =>
            {
                DirectoryInfo folder = new DirectoryInfo(Path.Combine(cacheDir, name));
                if (folder.Exists && folder.LinkTarget == null) entries = folder.GetFileSystemInfos();
            }, failed);
            foreach (FileSystemInfo entry in entries) attempt(() =>
            {
                if (name == SafetyRules.ShareFolderName && isFreshBackup(entry)) return;
                if (entry is DirectoryInfo sub && sub.LinkTarget == null) sub.Delete(true);   // a link inside goes as a link: .NET does not go through it
                else entry.Delete();
            }, failed);
        }
    }

    private static bool isFreshBackup(FileSystemInfo entry) => entry.LinkTarget == null
        && DateTime.UtcNow - entry.LastWriteTimeUtc < TimeSpan.FromMinutes(BackupKeepMinutes)
        && (entry is DirectoryInfo sub ? sub.GetFiles("*.ixi").Length > 0 : entry.Extension == ".ixi");
}
