using System;
using System.IO;

namespace SPIXI;

/* Delete account, the copies in the app's cache (Android). MAUI's file picker copies each picked file to <cache>/<PickerFolder>/<guid>/<name>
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
            });
            foreach (FileSystemInfo entry in entries) attempt(() =>
            {
                if (name == SafetyRules.ShareFolderName && isFreshBackup(entry)) return;
                if (entry is DirectoryInfo sub && sub.LinkTarget == null) sub.Delete(true);   // a link inside goes as a link: .NET does not go through it
                else entry.Delete();
            });
        }

        void attempt(Action step)
        {
            try { step(); } catch (Exception e) { failed(e.GetType().Name); }
        }
    }

    private static bool isFreshBackup(FileSystemInfo entry) => entry.LinkTarget == null
        && DateTime.UtcNow - entry.LastWriteTimeUtc < TimeSpan.FromMinutes(BackupKeepMinutes)
        && (entry is DirectoryInfo sub ? sub.GetFiles("*.ixi").Length > 0 : entry.Extension == ".ixi");
}
