using SPIXI.Interfaces;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Drawing;
using System.Threading.Tasks;
using Microsoft.Maui.Storage;
using System.IO;
using System;
using System.Linq;
using Microsoft.Maui.Devices;
using Microsoft.Maui.ApplicationModel;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Security.Principal;
using IXICore.Meta;

namespace Spixi
{
    public class SFilePicker
    {
        static TaskCompletionSource<SpixiImageData?> taskCompletionSource;

        public static async Task<SpixiImageData?> PickImageAsync()
        {
            // Merges Microsoft's built-in platform definitions for Images, Videos, and Audio
            var allMediaTypes = new FilePickerFileType(new Dictionary<DevicePlatform, IEnumerable<string>>
            {
                { DevicePlatform.WinUI, FilePickerFileType.Images.Value
                .Concat(FilePickerFileType.Videos.Value)
                .Concat(new[] { ".mp3", ".wav", ".aac", ".ogg", ".flac", ".m4a", ".wma" }) }
            });

            var options = new PickOptions
            {
                // Simply swap out ".Images" for your combined object
                FileTypes = allMediaTypes,
            };

            FileResult? fileData;
            try
            {
                fileData = await FilePicker.PickAsync(options);
            }
            catch (Exception ex) when (isPickerBrokerFailure(ex))
            {
                // The file picker of WinUI throws E_FAIL (0x80004005) when the process runs as administrator: the service behind it refuses such a
                // process. The classic Win32 dialog works in both cases.
                Logging.warn("SFilePicker: the WinUI picker failed (#568), the Win32 dialog takes over: " + ex.GetType().Name);
                return await pickWithWin32Async(MEDIA_FILTER);
            }

            if (fileData == null)
                return null; // User canceled file picking

            SpixiImageData spixi_img_data = new() { name = Path.GetFileName(fileData.FullPath), path = fileData.FullPath, stream = await fileData.OpenReadAsync() };

            // Return Task object
            return spixi_img_data;
        }

        public static async Task<SpixiImageData?> PickFileAsync()
        {
            FileResult? fileData;
            try
            {
                fileData = await FilePicker.PickAsync();
            }
            catch (Exception ex) when (isPickerBrokerFailure(ex))
            {
                // As in PickImageAsync. The restore of an account uses this method (LaunchPage.onSelectFile).
                Logging.warn("SFilePicker: the WinUI picker failed (#568), the Win32 dialog takes over: " + ex.GetType().Name);
                return await pickWithWin32Async(ALL_FILTER);
            }

            if (fileData == null)
                return null; // User canceled file picking

            SpixiImageData spixi_img_data = new() { name = Path.GetFileName(fileData.FullPath), path = fileData.FullPath, stream = await fileData.OpenReadAsync() };

            // Return Task object
            return spixi_img_data;
        }

        /* The photo pick of a chat (`ixian:sendmedia`) on Windows: images only, several at once (MAUI PickMultipleAsync). The picker has no limit, so
         * there is an entry without a stream for each photo above `max`, and the caller can say `tooMany`. When the picker fails, the Win32 dialog
         * takes over (PhotoRules.parseMultiSelect reads its answer). The paths come from the dialog of the system, never from a page. Cancelled = an
         * empty list. */
        public static async Task<List<SpixiImageData>> PickImagesAsync(int max)
        {
            List<string> paths = new List<string>();
            int total = 0;
            try
            {
                IEnumerable<FileResult?>? results = await FilePicker.PickMultipleAsync(new PickOptions { FileTypes = FilePickerFileType.Images });
                if (results != null)
                {
                    foreach (FileResult? r in results)
                    {
                        if (r == null || string.IsNullOrEmpty(r.FullPath))
                        {
                            continue;
                        }
                        total++;
                        if (paths.Count < max)
                        {
                            paths.Add(r.FullPath);
                        }
                    }
                }
            }
            catch (Exception pickEx) when (isPickerBrokerFailure(pickEx))
            {
                Logging.warn("SFilePicker: the WinUI picker failed (#568), the Win32 dialog takes over: " + pickEx.GetType().Name);
                string? buffer = await MainThread.InvokeOnMainThreadAsync(() => showWin32OpenDialogMulti(IMAGE_FILTER));
                List<string> all = SPIXI.PhotoRules.parseMultiSelect(buffer, 1000);
                total = all.Count;
                for (int i = 0; i < all.Count && i < max; i++)
                {
                    paths.Add(all[i]);
                }
            }
            List<SpixiImageData> picked = new List<SpixiImageData>();
            foreach (string path in paths)
            {
                Stream? st = null;
                try
                {
                    st = File.OpenRead(path);
                }
                catch (Exception e)
                {
                    Logging.warn("Photo pick: a picked item could not be opened (" + e.GetType().Name + ")");   // the TYPE — a message carries the path
                }
                picked.Add(new SpixiImageData() { name = "", path = "", stream = st });
            }
            for (int i = picked.Count; i < total; i++)
            {
                picked.Add(new SpixiImageData() { name = "", path = "", stream = null });
            }
            return picked;
        }

        /** No camera on this platform: the page gets no `camera` capability. */
        public static Task<SpixiImageData?> CapturePhotoAsync(long cap)
        {
            return Task.FromResult<SpixiImageData?>(null);
        }

        private const string IMAGE_FILTER = "Images\0*.jpg;*.jpeg;*.png;*.gif;*.bmp;*.webp;*.heic\0";
        private const int OFN_ALLOWMULTISELECT = 0x00000200;

        // As showWin32OpenDialog, for several files: returns the WHOLE buffer with its zero characters, for parseMultiSelect.
        private static string? showWin32OpenDialogMulti(string filter)
        {
            IntPtr buffer = Marshal.AllocHGlobal(PATH_BUFFER_CHARS * sizeof(char));
            try
            {
                Marshal.Copy(new byte[PATH_BUFFER_CHARS * sizeof(char)], 0, buffer, PATH_BUFFER_CHARS * sizeof(char));
                OPENFILENAMEW ofn = new OPENFILENAMEW
                {
                    hwndOwner = mainWindowHandle(),
                    lpstrFilter = filter,
                    nFilterIndex = 1,
                    lpstrFile = buffer,
                    nMaxFile = PATH_BUFFER_CHARS,
                    Flags = OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR | OFN_ALLOWMULTISELECT
                };
                ofn.lStructSize = Marshal.SizeOf(ofn);
                if (GetOpenFileNameW(ref ofn))
                {
                    return Marshal.PtrToStringUni(buffer, PATH_BUFFER_CHARS);
                }
                int error = CommDlgExtendedError();
                if (error != 0)
                {
                    Logging.error("SFilePicker: the Win32 open dialog failed, CommDlgExtendedError=" + error);
                }
                return null;
            }
            finally
            {
                Marshal.FreeHGlobal(buffer);
            }
        }

        public static byte[] ResizeImage(byte[] imageData, int newWidth, int newHeight, long quality)
        {
            using var originalImage = new Bitmap(new MemoryStream(imageData));

            int originalWidth = originalImage.Width;
            int originalHeight = originalImage.Height;

            float widthRatio = (float)newWidth / originalWidth;
            float heightRatio = (float)newHeight / originalHeight;

            float ratio = Math.Max(widthRatio, heightRatio);

            int resizedPreCropWidth = (int)Math.Round(originalWidth * ratio);
            int resizedPreCropHeight = (int)Math.Round(originalHeight * ratio);

            // Full area to crop on resized image
            int resizedCropX = resizedPreCropWidth - newWidth;
            int resizedCropY = resizedPreCropHeight - newHeight;

            int croppedWidth = (int)((resizedPreCropWidth - resizedCropX) / ratio);
            int croppedHeight = (int)((resizedPreCropHeight - resizedCropY) / ratio);

            // Half of area to crop on original image
            int cropX = (int)(resizedCropX / ratio / 2);
            int cropY = (int)(resizedCropY / ratio / 2);

            // Crop and resize
            var resizedImage = new Bitmap(newWidth, newHeight);
            using var graphics = Graphics.FromImage(resizedImage);
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.DrawImage(originalImage, new Rectangle(0, 0, newWidth, newHeight), new Rectangle(cropX, cropY, croppedWidth, croppedHeight), GraphicsUnit.Pixel);

            // Convert to JPEG
            var encoder = ImageCodecInfo.GetImageDecoders().First(codec => codec.FormatID == System.Drawing.Imaging.ImageFormat.Jpeg.Guid);
            var encoderParameters = new EncoderParameters(1);
            encoderParameters.Param[0] = new EncoderParameter(Encoder.Quality, quality);

            using var outputStream = new MemoryStream();
            resizedImage.Save(outputStream, encoder, encoderParameters);
            return outputStream.ToArray();
        }

        // ── the classic Win32 open dialog ──
        // For when the WinUI picker fails (isPickerBrokerFailure; the reason is in PickImageAsync): GetOpenFileNameW of comdlg32 needs no service.
        // The path comes from the dialog of the system, never from a page.

        /* All the ways in which the picker can fail like that: COMException, UnauthorizedAccessException, or one of them inside another exception.
         * The log names the type.
         * ⚠ NOT OperationCanceledException: a cancel is an answer, and no second dialog may open over it. */
        private static bool isPickerBrokerFailure(Exception ex)
        {
            for (Exception? e = ex; e != null; e = e.InnerException)
            {
                if (e is OperationCanceledException)
                {
                    return false;
                }
                if (e is COMException || e is UnauthorizedAccessException)
                {
                    return true;
                }
            }
            return false;
        }

        private const string ALL_FILTER = "All files\0*.*\0";

        /* No "All files" here: the picker that this replaces offers media only, and the callers for a profile picture give the file to ResizeImage,
         * which throws on anything else. */
        private const string MEDIA_FILTER =
            "Media files\0*.jpg;*.jpeg;*.png;*.gif;*.bmp;*.webp;*.heic;*.mp4;*.mov;*.avi;*.mkv;*.wmv;*.m4v;*.3gp;*.webm;*.mp3;*.wav;*.aac;*.ogg;*.flac;*.m4a;*.wma\0";

        private const int OFN_NOCHANGEDIR = 0x00000008;
        private const int OFN_PATHMUSTEXIST = 0x00000800;
        private const int OFN_FILEMUSTEXIST = 0x00001000;
        private const int OFN_EXPLORER = 0x00080000;

        // The dialog writes the chosen path into lpstrFile. 32k wide characters is
        // the classic ceiling for a single selection.
        private const int PATH_BUFFER_CHARS = 32768;

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        private struct OPENFILENAMEW
        {
            public int lStructSize;
            public IntPtr hwndOwner;
            public IntPtr hInstance;
            public string? lpstrFilter;
            public string? lpstrCustomFilter;
            public int nMaxCustFilter;
            public int nFilterIndex;
            public IntPtr lpstrFile;
            public int nMaxFile;
            public string? lpstrFileTitle;
            public int nMaxFileTitle;
            public string? lpstrInitialDir;
            public string? lpstrTitle;
            public int Flags;
            public ushort nFileOffset;
            public ushort nFileExtension;
            public string? lpstrDefExt;
            public IntPtr lCustData;
            public IntPtr lpfnHook;
            public string? lpTemplateName;
            public IntPtr pvReserved;
            public int dwReserved;
            public int FlagsEx;
        }

        // No SetLastError: this export reports through CommDlgExtendedError, not GetLastError.
        [DllImport("comdlg32.dll", CharSet = CharSet.Unicode)]
        private static extern bool GetOpenFileNameW(ref OPENFILENAMEW ofn);

        [DllImport("comdlg32.dll")]
        private static extern int CommDlgExtendedError();

        // Does the process run as administrator? This decides if the WinUI picker works, so the log says it once when the Win32 dialog takes over.
        private static bool isElevated()
        {
            try
            {
                using WindowsIdentity identity = WindowsIdentity.GetCurrent();
                return new WindowsPrincipal(identity).IsInRole(WindowsBuiltInRole.Administrator);
            }
            catch (Exception)
            {
                return false;
            }
        }

        // The MAUI window handle, so the dialog is modal to the app and cannot go
        // behind it. IntPtr.Zero (no window yet) still opens a usable dialog.
        private static IntPtr mainWindowHandle()
        {
            try
            {
                var window = Microsoft.Maui.Controls.Application.Current?.Windows?.FirstOrDefault();
                if (window?.Handler?.PlatformView is Microsoft.UI.Xaml.Window xamlWindow)
                    return WinRT.Interop.WindowNative.GetWindowHandle(xamlWindow);
            }
            catch (Exception ex)
            {
                Logging.warn("SFilePicker: no window handle for the Win32 dialog: " + ex.GetType().Name);
            }
            return IntPtr.Zero;
        }

        private static async Task<SpixiImageData?> pickWithWin32Async(string filter)
        {
            Logging.info("SFilePicker: the Win32 open dialog runs (#568), elevated=" + isElevated());

            string? path = await MainThread.InvokeOnMainThreadAsync(() => showWin32OpenDialog(filter));

            if (string.IsNullOrEmpty(path))
                return null; // the user canceled, or the dialog failed and said so

            try
            {
                return new SpixiImageData
                {
                    name = Path.GetFileName(path),
                    path = path,
                    stream = File.OpenRead(path)
                };
            }
            catch (Exception ex)
            {
                /* The caller shows an alert for null. The type only, never ex.Message: the text of a file error holds the full path, and the log can
                 * be shared. */
                Logging.error("SFilePicker: the Win32 dialog chose a file we cannot open: " + ex.GetType().Name);
                return null;
            }
        }

        // Runs the modal dialog. Must run on the UI thread: the common dialog pumps
        // its own messages and owns the app window while it is open.
        private static string? showWin32OpenDialog(string filter)
        {
            IntPtr buffer = Marshal.AllocHGlobal(PATH_BUFFER_CHARS * sizeof(char));
            try
            {
                // A dirty buffer reads back as a path the user never chose.
                Marshal.Copy(new byte[PATH_BUFFER_CHARS * sizeof(char)], 0, buffer, PATH_BUFFER_CHARS * sizeof(char));

                OPENFILENAMEW ofn = new OPENFILENAMEW
                {
                    hwndOwner = mainWindowHandle(),
                    lpstrFilter = filter,
                    nFilterIndex = 1,
                    lpstrFile = buffer,
                    nMaxFile = PATH_BUFFER_CHARS,
                    Flags = OFN_EXPLORER | OFN_FILEMUSTEXIST | OFN_PATHMUSTEXIST | OFN_NOCHANGEDIR
                };
                ofn.lStructSize = Marshal.SizeOf(ofn);

                if (GetOpenFileNameW(ref ofn))
                    return Marshal.PtrToStringUni(buffer);

                int error = CommDlgExtendedError();
                if (error != 0)
                    Logging.error("SFilePicker: the Win32 open dialog failed, CommDlgExtendedError=" + error);

                return null; // error == 0 is a normal cancel
            }
            finally
            {
                Marshal.FreeHGlobal(buffer);
            }
        }
    }
}
