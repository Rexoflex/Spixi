using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using CommunityToolkit.Maui.Alerts;
using CommunityToolkit.Maui.Storage;
using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.ApplicationModel.DataTransfer;
using SPIXI;

namespace Spixi
{
    public class SFileOperations
    {
        public static void open(string filepath)
        {
            Platforms.Windows.WebViewStoreFolder.launch(() => Process.Start(new ProcessStartInfo
            {
                FileName = filepath,
                UseShellExecute = true
            }));
        }

        /* ★ S12 D (#1266 / #1267 — WALK #1266: the viewer's Save sent `savephoto` 8× on Windows, C# logged nothing). The
         * outer Task is what the log export calls; a backup calls shareBackup. The work is saveAs. */
        public static async Task<Task<bool>> share(string filepath, string title)
        {
            string outcome = await saveAs(filepath);
            return Task.FromResult(outcome == S11MediaRules.SaveOk);
        }

        /** The three answers, for a backup and for the Save of the photo viewer. The caller tells a failure in the user's language, so no toast. The whole file is read first: the user can
         *  pick the file in Spixi's own folder, and the saver empties its target before it reads. */
        public static Task<string> shareBackup(string filepath, string title) => saveAs(filepath, true);
        public static Task<string> savePhoto(string filepath, string name) => saveAs(filepath, true);
        public const string PhotoCaps = ",savePhoto,savePhotos,sharePhotos";

        /** One question for a folder, then all photos into it; nothing that is there is written over. A cancel = (0, 0). */
        public static async Task<(int done, int failed)> savePhotos(List<(string path, string name)> files)
        {
            FolderPickerResult picked = await FolderPicker.Default.PickAsync(CancellationToken.None);
            if (picked.IsCancelled) return (0, 0);
            picked.EnsureSuccess();
            string folder = picked.Folder.Path;
            return await Task.Run(() =>
            {
                int done = 0;
                foreach (var f in files)
                {
                    try { S11MediaRules.copyInto(folder, f.path, f.name); done++; }
                    catch (Exception e) { Logging.warn("A photo was not saved (" + e.GetType().Name + ")"); }
                }
                return (done, files.Count - done);
            });
        }

        /** The share window of Windows; what the other app does is not reported. */
        public static async Task<(int done, int failed)> sharePhotos(List<(string path, string name)> files)
        {
            await Share.Default.RequestAsync(new ShareMultipleFilesRequest { Files = files.ConvertAll(f => new ShareFile(f.path)) });
            return (files.Count, 0);
        }

        /* ★ S12 D (#1266 candidate): the platform "Save as" for C#'s own file → S11MediaRules.SaveOk | SaveCancel | SaveFail.
         *   · the source opens SHARE-TOLERANT (read; others may keep it open for read / write / delete) — File.OpenRead
         *     refused a file another handle still held, and that IOException was swallowed in silence;
         *   · FileSaver runs on the UI thread (its FileSavePicker is bound to the window — CommunityToolkit 14.2.0
         *     FileSaverImplementation.windows.cs); a caller off it is marshalled, a caller on it (both today) runs as before;
         *   · a cancel (an OperationCanceledException in the result) is not a failure: no toast, no warn;
         *   · a failure logs the exception TYPE only (never its message — it can carry a path) and keeps the toast;
         *   · the source open failing — IOException (FileNotFound / DirectoryNotFound / a share violation) or
         *     UnauthorizedAccessException (no read access; ★ S12 D2 #46 R1-MINOR-2: it escaped to the backup / log callers)
         *     → its TYPE logged, SaveFail. Nothing else is caught here (FileSaver reports its own failures in the result). */
        public static async Task<string> saveAs(string filepath, bool callerTells = false)
        {
            try
            {
                string fileName = Path.GetFileName(filepath);
                using FileStream fileStream = new FileStream(filepath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
                using MemoryStream whole = new MemoryStream();
                if (callerTells) { fileStream.CopyTo(whole); whole.Position = 0; }
                Stream source = callerTells ? whole : fileStream;
                FileSaverResult fileSaverResult = MainThread.IsMainThread
                    ? await FileSaver.Default.SaveAsync(fileName, source, CancellationToken.None)
                    : await MainThread.InvokeOnMainThreadAsync(async () => await FileSaver.Default.SaveAsync(fileName, source, CancellationToken.None));   // the BackupPage.xaml.cs:210 shape (Func<Task<T>> → T)
                string outcome = S11MediaRules.saveOutcome(fileSaverResult.IsSuccessful, fileSaverResult.Exception is OperationCanceledException);
                if (outcome == S11MediaRules.SaveFail)
                {
                    Logging.warn("share failed: " + (fileSaverResult.Exception?.GetType().Name ?? "none"));
                    if (!callerTells) try
                    {
                        await Toast.Make("The file was not saved. Error: " + (fileSaverResult.Exception?.Message ?? "")).Show(CancellationToken.None);
                    }
                    catch (Exception e)
                    {
                        Logging.warn("share toast failed: " + e.GetType().Name);
                    }
                }
                return outcome;
            }
            catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
            {
                Logging.warn("share failed: " + e.GetType().Name);
                return S11MediaRules.SaveFail;
            }
        }

    }
}
