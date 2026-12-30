using System;
using System.Threading.Tasks;
using Windows.Graphics.Imaging;
using Windows.Storage;
using Windows.Storage.Streams;

namespace Spixi
{
/* Small pictures, made off the UI thread. makeJpeg: the preview for a tile, a square from the middle, about maxPx on a side, JPEG. The decode is
 * bounded: the bitmap in full size is never made, so many large photos cannot use up the memory. The path comes from the app (its own file, or the
 * one that the picker gave), never from a page. ⚠ The caller tests the size and the first bytes of the file (ImageSniff.looksLikeImage) before it
 * calls. Anything unexpected = null (the tile keeps its icon). The EXIF rotation is not applied to a tile here (iOS and Mac apply it), so a photo can
 * lie on its side on a tile. */
    public static class SThumbnail
    {
        public static byte[]? makeJpeg(string path, int maxPx)
        {
            try
            {
                return makeAsync(path, maxPx).GetAwaiter().GetResult();   // a thread-pool caller (no sync context to deadlock)
            }
            catch (Exception)
            {
                return null;
            }
        }

        private static async Task<byte[]?> makeAsync(string path, int maxPx)
        {
            StorageFile file = await StorageFile.GetFileFromPathAsync(path);
            using IRandomAccessStream input = await file.OpenReadAsync();
            BitmapDecoder decoder = await BitmapDecoder.CreateAsync(input);
            uint w = decoder.PixelWidth;
            uint h = decoder.PixelHeight;
            if (w == 0 || h == 0)
            {
                return null;
            }
            double scale = Math.Min(1.0, (double)maxPx / Math.Min(w, h));
            uint sw = (uint)Math.Max(1, Math.Round(w * scale));
            uint sh = (uint)Math.Max(1, Math.Round(h * scale));
            uint side = Math.Min(sw, sh);
            BitmapTransform transform = new BitmapTransform
            {
                ScaledWidth = sw,
                ScaledHeight = sh,
                InterpolationMode = BitmapInterpolationMode.Fant,
                Bounds = new BitmapBounds { X = (sw - side) / 2, Y = (sh - side) / 2, Width = side, Height = side },
            };
            PixelDataProvider pixels = await decoder.GetPixelDataAsync(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied,
                transform, ExifOrientationMode.IgnoreExifOrientation, ColorManagementMode.DoNotColorManage);
            using InMemoryRandomAccessStream output = new InMemoryRandomAccessStream();
            BitmapPropertySet props = new BitmapPropertySet
            {
                { "ImageQuality", new BitmapTypedValue(0.6, Windows.Foundation.PropertyType.Single) },
            };
            BitmapEncoder encoder = await BitmapEncoder.CreateAsync(BitmapEncoder.JpegEncoderId, output, props);
            encoder.SetPixelData(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied, side, side, 96, 96, pixels.DetachPixelData());
            await encoder.FlushAsync();
            byte[] bytes = new byte[output.Size];
            using DataReader reader = new DataReader(output.GetInputStreamAt(0));
            await reader.LoadAsync((uint)output.Size);
            reader.ReadBytes(bytes);
            return bytes;
        }

        private const int MaxLongSide = 2048;   // the largest long edge of a viewer picture

        /* The picture for the full-screen viewer, and the encoder of the photos that the chat sends. As makeJpeg, with these differences: the whole
         * picture (no crop), the long edge is ≤ maxEdge (≤ MaxLongSide), and the EXIF rotation is applied: read from System.Photo.Orientation, done
         * by ViewerRules.orientBgra (the decode ignores it, so the size that is asked for is clear). JPEG q82. The encoder gets bare pixels and no
         * property but the quality, so no EXIF and no place leaves with a photo. Not on the UI thread: the caller is a thread of the pool, so the
         * wait below cannot block itself. The path and the test of the file: as makeJpeg. Anything unexpected = null. */
        public static byte[]? makeViewerJpeg(string path, int maxEdge)
        {
            try
            {
                return makeViewerAsync(path, maxEdge).GetAwaiter().GetResult();
            }
            catch (Exception)
            {
                return null;
            }
        }

        private static async Task<byte[]?> makeViewerAsync(string path, int maxEdge)
        {
            if (maxEdge <= 0)
            {
                return null;
            }
            StorageFile file = await StorageFile.GetFileFromPathAsync(path);
            using IRandomAccessStream input = await file.OpenReadAsync();
            BitmapDecoder decoder = await BitmapDecoder.CreateAsync(input);
            uint w = decoder.PixelWidth;
            uint h = decoder.PixelHeight;
            if (w == 0 || h == 0)
            {
                return null;
            }
            double scale = Math.Min(1.0, (double)Math.Min(maxEdge, MaxLongSide) / Math.Max(w, h));
            uint sw = (uint)Math.Max(1, Math.Round(w * scale));
            uint sh = (uint)Math.Max(1, Math.Round(h * scale));
            BitmapTransform transform = new BitmapTransform
            {
                ScaledWidth = sw,
                ScaledHeight = sh,
                InterpolationMode = BitmapInterpolationMode.Fant,
            };
            PixelDataProvider pixels = await decoder.GetPixelDataAsync(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied,
                transform, ExifOrientationMode.IgnoreExifOrientation, ColorManagementMode.DoNotColorManage);
            byte[] raw = pixels.DetachPixelData();
            int orientation = await orientationOf(decoder);
            byte[] oriented = SPIXI.ViewerRules.orientBgra(raw, (int)sw, (int)sh, orientation, out int ow, out int oh);
            using InMemoryRandomAccessStream output = new InMemoryRandomAccessStream();
            BitmapPropertySet props = new BitmapPropertySet
            {
                { "ImageQuality", new BitmapTypedValue(0.82, Windows.Foundation.PropertyType.Single) },
            };
            BitmapEncoder encoder = await BitmapEncoder.CreateAsync(BitmapEncoder.JpegEncoderId, output, props);
            encoder.SetPixelData(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Premultiplied, (uint)ow, (uint)oh, 96, 96, oriented);
            await encoder.FlushAsync();
            byte[] bytes = new byte[output.Size];
            using DataReader reader = new DataReader(output.GetInputStreamAt(0));
            await reader.LoadAsync((uint)output.Size);
            reader.ReadBytes(bytes);
            return bytes;
        }

        /** The frame's EXIF orientation (1–8); 1 when the format has none (PNG, GIF, BMP) or the read fails. */
        private static async Task<int> orientationOf(BitmapDecoder decoder)
        {
            try
            {
                const string key = "System.Photo.Orientation";
                BitmapPropertySet found = await decoder.BitmapProperties.GetPropertiesAsync(new[] { key });
                if (found.TryGetValue(key, out BitmapTypedValue? v) && v != null && v.Value != null)
                {
                    int o = Convert.ToInt32(v.Value, System.Globalization.CultureInfo.InvariantCulture);
                    return o >= 1 && o <= 8 ? o : 1;
                }
            }
            catch (Exception)
            {
            }
            return 1;
        }
    }
}
