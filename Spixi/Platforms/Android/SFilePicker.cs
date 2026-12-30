using System.IO;
using System.Threading.Tasks;
using Android.Content;
using SPIXI.Interfaces;
using Android.Graphics;
using System;
using System.Collections.Generic;
using Microsoft.Maui.Storage;
using Microsoft.Maui.Media;
using Microsoft.Maui.ApplicationModel;

namespace Spixi
{
    public class SFilePicker
    {
        public static Task<SpixiImageData?> PickImageAsync()
        {
            // Define the Intent for getting images
            Intent intent = new Intent();
            intent.SetType("image/*");
            intent.SetAction(Intent.ActionGetContent);

            // Get the MainActivity instance
            MainActivity activity = MainActivity.Instance;

            // Our own picker pauses the app: the app lock must not come up on the way back (one time, and only for a short time: see App).
            App.noteOwnIntentRoundTrip();

            try
            {
                // Start the picture-picker activity (resumes in MainActivity.cs)
                activity.StartActivityForResult(
                    Intent.CreateChooser(intent, "Select Picture"),
                    MainActivity.PickImageId);
            }
            catch (Exception)
            {
                App.clearOwnIntentStamp();   // nothing was opened: the lock works as always
                throw;
            }

            // Save the TaskCompletionSource object as a MainActivity property
            activity.PickImageTaskCompletionSource = new TaskCompletionSource<SpixiImageData?>();

            // Return Task object
            return activity.PickImageTaskCompletionSource.Task;
        }

        public static async Task<SpixiImageData?> PickFileAsync()
        {
            // As in PickImageAsync: the lock must not come up after our own picker.
            App.noteOwnIntentRoundTrip();
            FileResult? fileData;
            try
            {
                fileData = await FilePicker.PickAsync();
            }
            catch (Exception)
            {
                App.clearOwnIntentStamp();   // nothing was opened: the lock works as always
                throw;
            }
            if (fileData == null)
                return null; // User canceled file picking

            /* FileName is the DISPLAY_NAME of the document provider: free text. With the switch on, only the base name is taken
             * (SafetyRules.safeBaseName: no separators, no control or bidi characters), as Path.GetFileName gives it on the other platforms. It is
             * shown and sent; no path that the app writes is made from it. A null name stays null: LaunchPage then shows the path. */
            string? picked_name = SPIXI.SpixiFlags.SafePick && fileData.FileName != null ? SPIXI.SafetyRules.safeBaseName(fileData.FileName) : fileData.FileName;
            SpixiImageData spixi_img_data = new SpixiImageData() { name = picked_name, path = fileData.FullPath, stream = await fileData.OpenReadAsync() };

            // Return Task object
            return spixi_img_data;
        }

        /* The photo pick of a chat (`ixian:sendmedia`): several images at once, with ACTION_GET_CONTENT and EXTRA_ALLOW_MULTIPLE (no storage
         * permission). The answer comes to MainActivity.OnActivityResult (PickImagesId): a stream for each of the first `max` photos, an entry
         * without a stream for each one above it, so that the caller can say `tooMany`. The path of a uri is not kept: it is not a file. Cancelled =
         * an empty list. */
        public static Task<List<SpixiImageData>> PickImagesAsync(int max)
        {
            Intent intent = new Intent(Intent.ActionGetContent);
            intent.SetType("image/*");
            intent.AddCategory(Intent.CategoryOpenable);
            intent.PutExtra(Intent.ExtraAllowMultiple, true);

            MainActivity activity = MainActivity.Instance;
            TaskCompletionSource<List<SpixiImageData>> tcs = new TaskCompletionSource<List<SpixiImageData>>();
            MainActivity.PickImagesMax = max;
            // an older pick that never got its answer ends here with an empty list, so that its caller is not busy for ever
            MainActivity.PickImagesTaskCompletionSource?.TrySetResult(new List<SpixiImageData>());
            MainActivity.PickImagesTaskCompletionSource = tcs;   // set BEFORE the start: the result can never find it unset

            App.noteOwnIntentRoundTrip();   // our own picker: the lock must not come up on the way back
            try
            {
                activity.StartActivityForResult(Intent.CreateChooser(intent, "Select Pictures"), MainActivity.PickImagesId);
            }
            catch (Exception)
            {
                App.clearOwnIntentStamp();
                MainActivity.PickImagesTaskCompletionSource = null;
                throw;
            }
            return tcs.Task;
        }

        /** The camera button shows only on a phone that has a camera. */
        /* One photo from the camera (`ixian:camera`), with MAUI's CapturePhotoAsync; the <queries> of the manifest name its intent. The permissions
         * are asked FIRST: a dialog of the system would use up the note that keeps the lock away. A refusal throws PermissionException (the page
         * hears `cameraDenied`). The file of the camera holds EXIF data (the place too): it is read into memory (at most cap + 1 bytes) and DELETED
         * at once. Cancelled = null. */
        public static bool CameraAvailable()
        {
            try
            {
                return MediaPicker.Default.IsCaptureSupported;
            }
            catch (Exception)
            {
                return false;
            }
        }

        public static async Task<SpixiImageData?> CapturePhotoAsync(long cap)
        {
            if (!MediaPicker.Default.IsCaptureSupported)
            {
                throw new FeatureNotSupportedException();
            }
            PermissionStatus status = await Permissions.CheckStatusAsync<Permissions.Camera>();
            if (status != PermissionStatus.Granted)
            {
                status = await Permissions.RequestAsync<Permissions.Camera>();
            }
            if (status != PermissionStatus.Granted)
            {
                throw new PermissionException("camera");
            }
            /* Up to Android 12 MAUI's CaptureAsync also asks for StorageWrite. It is asked here, before the note for the lock; a refusal counts as a
             * refusal of the camera. */
            if (!OperatingSystem.IsAndroidVersionAtLeast(33))
            {
                PermissionStatus storage = await Permissions.CheckStatusAsync<Permissions.StorageWrite>();
                if (storage != PermissionStatus.Granted)
                {
                    storage = await Permissions.RequestAsync<Permissions.StorageWrite>();
                }
                if (storage != PermissionStatus.Granted)
                {
                    throw new PermissionException(SPIXI.PhotoRules.StorageDeniedMarker);   // the page hears `storageDenied`
                }
            }
            App.noteOwnIntentRoundTrip();
            FileResult? shot;
            try
            {
                shot = await MediaPicker.Default.CapturePhotoAsync();
            }
            catch (Exception)
            {
                App.clearOwnIntentStamp();
                throw;
            }
            if (shot == null)
            {
                return null;
            }
            string tmp = shot.FullPath;
            // The read and the delete of the camera's file run off the UI thread.
            return await Task.Run(() =>
            {
                try
                {
                    using (Stream src = File.OpenRead(tmp))
                    {
                        return new SpixiImageData() { name = "", path = "", stream = readBounded(src, cap) };
                    }
                }
                finally
                {
                    try { File.Delete(tmp); } catch (Exception) { }
                }
            });
        }

        /** Read at most cap + 1 bytes into memory (a longer source is visible to the caller as Length > cap). */
        internal static MemoryStream readBounded(Stream src, long cap)
        {
            MemoryStream ms = new MemoryStream();
            byte[] buf = new byte[81920];
            long left = cap + 1;
            while (left > 0)
            {
                int n = src.Read(buf, 0, (int)Math.Min(buf.Length, left));
                if (n <= 0)
                {
                    break;
                }
                ms.Write(buf, 0, n);
                left -= n;
            }
            ms.Position = 0;
            return ms;
        }

        public static byte[] ResizeImage(byte[] image_data, int new_width, int new_height, int quality)
        {
            Bitmap original_image = BitmapFactory.DecodeByteArray(image_data, 0, image_data.Length);

            if (original_image == null)
            {
                return null;
            }

            // Calculate crop section

            int orig_width = original_image.Width;
            int orig_height = original_image.Height;

            float width_ratio = (float)new_width / orig_width;
            float height_ratio = (float)new_height / orig_height;

            float ratio = Math.Max(width_ratio, height_ratio);

            int resized_pre_crop_width = (int)Math.Round(orig_width * ratio);
            int resized_pre_crop_height = (int)Math.Round(orig_height * ratio);

            // full area to crop on resized image
            int resized_crop_x = resized_pre_crop_width - new_width;
            int resized_crop_y = resized_pre_crop_height - new_height;

            int cropped_width = (int)((resized_pre_crop_width - resized_crop_x) / ratio);
            int cropped_height = (int)((resized_pre_crop_height - resized_crop_y) / ratio);

            // half of area to crop on original image
            int crop_x = (int)(resized_crop_x / ratio / 2);
            int crop_y = (int)(resized_crop_y / ratio / 2);

            // End of calculate crop section

            Bitmap cropped_image = Bitmap.CreateBitmap(original_image, crop_x, crop_y, cropped_width, cropped_height);
            Bitmap resized_image = Bitmap.CreateScaledBitmap(cropped_image, new_width, new_height, false);

            using (MemoryStream ms = new MemoryStream())
            {
                resized_image.Compress(Bitmap.CompressFormat.Jpeg, quality, ms);
                resized_image.Dispose();
                cropped_image.Dispose();
                return ms.ToArray();
            }
        }

    }
}
