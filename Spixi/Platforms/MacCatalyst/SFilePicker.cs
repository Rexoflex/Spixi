using Foundation;
using IXICore.Meta;
using Microsoft.Maui.Devices;
using Microsoft.Maui.Storage;
using SPIXI.Interfaces;
using System;
using System.Collections.Generic;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading.Tasks;
using UIKit;

namespace Spixi
{
    public class SFilePicker
    {
        /* UIImagePickerController does not work in a Mac app (it throws), so the Mac picks an image with the file panel, with the types below: those
         * that UIImage can read. The panel gives the FILE, and a photo on a Mac is often HEIC, which Android and Windows cannot show: so
         * PickImageAsync makes a JPEG from each format but JPEG, PNG and GIF (a GIF would lose its animation). */
        static readonly FilePickerFileType MacPickableImages = new FilePickerFileType(new Dictionary<DevicePlatform, IEnumerable<string>>
        {
            { DevicePlatform.MacCatalyst, new[] { "public.jpeg", "public.png", "com.compuserve.gif", "public.heic", "public.heif", "public.tiff", "com.microsoft.bmp", "org.webmproject.webp" } },
        });

        public static async Task<SpixiImageData?> PickImageAsync()
        {
            FileResult? fileData = await FilePicker.PickAsync(new PickOptions { FileTypes = MacPickableImages });
            if (fileData == null)
                return null; // user cancelled

            string name = Path.GetFileName(fileData.FullPath);
            string ext = Path.GetExtension(name).ToLowerInvariant();
            if (ext == ".jpg" || ext == ".jpeg" || ext == ".png" || ext == ".gif")
            {
                return new SpixiImageData() { name = name, path = fileData.FullPath, stream = await fileData.OpenReadAsync() };
            }

            string fullPath = fileData.FullPath;
            // The decode and the encode of a large photo run off the UI thread.
            NSData? jpeg = await Task.Run(() =>
            {
                try
                {
                    using (UIImage? image = UIImage.FromFile(fullPath))
                    {
                        return image?.AsJPEG(0.9f);
                    }
                }
                catch (Exception e)
                {
                    Logging.error("Mac image pick: re-encode to JPEG failed: " + e.GetType().Name);
                    return null;
                }
            });
            if (jpeg == null)
            {
                Logging.warn("Mac image pick: the picked image could not be decoded, it was not sent");
                return null;
            }
            string jpgName = Path.GetFileNameWithoutExtension(name) + ".jpg";
            // path "" = the transfer reads the stream and not the file, as on iOS. The sender then keeps no local copy for the preview after a
            // restart.
            return new SpixiImageData() { name = jpgName, path = "", stream = jpeg.AsStream() };
        }

        public static async Task<SpixiImageData?> PickFileAsync()
        {
            FileResult? fileData = await FilePicker.PickAsync();
            if (fileData == null)
                return null; // User canceled file picking

            SpixiImageData spixi_img_data = new SpixiImageData() { name = Path.GetFileName(fileData.FullPath), path = fileData.FullPath, stream = await fileData.OpenReadAsync() };

            // Return Task object
            return spixi_img_data;
        }

        /* The photo pick of a chat (`ixian:sendmedia`) on the Mac: the file panel with several files, for the types above. The streams are the files
         * as they are: the app reads HEIC, PNG and the others itself (SThumbnail.makeViewerJpeg) and encodes one time, with PhotoRules. An entry
         * without a stream for each photo above `max`, so that the caller can say `tooMany`. Cancelled = an empty list. */
        public static async Task<List<SpixiImageData>> PickImagesAsync(int max)
        {
            List<SpixiImageData> picked = new List<SpixiImageData>();
            IEnumerable<FileResult?>? results = await FilePicker.PickMultipleAsync(new PickOptions { FileTypes = MacPickableImages });
            if (results == null)
            {
                return picked;
            }
            foreach (FileResult? r in results)
            {
                if (r == null)
                {
                    continue;
                }
                Stream? st = null;
                if (picked.Count < max)
                {
                    try
                    {
                        st = await r.OpenReadAsync();
                    }
                    catch (Exception e)
                    {
                        Logging.warn("Photo pick: a picked item could not be opened (" + e.GetType().Name + ")");
                    }
                }
                picked.Add(new SpixiImageData() { name = "", path = "", stream = st });
            }
            return picked;
        }

        /** No camera on this platform: the page gets no `camera` capability. */
        public static Task<SpixiImageData?> CapturePhotoAsync(long cap)
        {
            return Task.FromResult<SpixiImageData?>(null);
        }

        public static byte[] ResizeImage(byte[] image_data, int new_width, int new_height, int quality)
        {
            UIImage original_image = ImageFromByteArray(image_data);

            if (original_image == null)
            {
                return null;
            }

            // Calculate crop section

            float orig_width = (float)original_image.Size.Width;
            float orig_height = (float)original_image.Size.Height;

            float width_ratio = new_width / orig_width;
            float height_ratio = new_height / orig_height;

            float ratio = (float)Math.Max(width_ratio, height_ratio);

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

            UIGraphics.BeginImageContext(new System.Drawing.SizeF(cropped_width, cropped_height));
            var context = UIGraphics.GetCurrentContext();
            var clippedRect = new RectangleF(0, 0, cropped_width, cropped_height);
            context.ClipToRect(clippedRect);
            var imgSize = original_image.Size;
            var drawRect = new RectangleF(-crop_x, -crop_y, (float)imgSize.Width, (float)imgSize.Height);
            original_image.Draw(drawRect);
            var cropped_image = UIGraphics.GetImageFromCurrentImageContext();
            UIGraphics.EndImageContext();

            UIGraphics.BeginImageContext(new System.Drawing.SizeF(new_width, new_height));
            cropped_image.Draw(new RectangleF(0, 0, new_width, new_height));
            var resized_image = UIGraphics.GetImageFromCurrentImageContext();
            UIGraphics.EndImageContext();

            var bytes_imagen = resized_image.AsJPEG((NFloat)quality / 100).ToArray();
            resized_image.Dispose();
            cropped_image.Dispose();

            return bytes_imagen;
        }

        public static UIKit.UIImage ImageFromByteArray(byte[] data)
        {
            if (data == null)
            {
                return null;
            }

            UIKit.UIImage image;
            try
            {
                image = new UIKit.UIImage(Foundation.NSData.FromArray(data));
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in ImageFromBytes: " + e);
                return null;
            }

            return image;
        }

    }
}
