using IXICore.Meta;
using System;
using System.IO;
using System.Threading.Tasks;
using Windows.ApplicationModel.DataTransfer;
using Windows.Storage.Streams;

namespace Spixi
{
    /* Reads ONE image from the clipboard (`ixian:pasteImage`): only when the user pasted into the message field and the page saw an image type there;
     * the page never reads the bytes. At most cap + 1 bytes are read. Nothing else on the clipboard is read, and no file is named. null = no image
     * (the page hears `clipboardEmpty`). Clipboard.GetContent runs on the UI thread. The log gets the type of an exception only. Never throws. */
    public static class SClipboardImage
    {
        /** The answer "larger than the cap", without a buffer of that size: the caller compares the reference. */
        public static readonly byte[] TooBig = new byte[1];

        /* First the format "PNG" (browsers, screenshot tools and office programs put a compressed PNG there). The Bitmap format is not compressed, and a
         * screenshot of a large screen is above the cap: only when there is no PNG. */
        public static async Task<byte[]?> readAsync(long cap)
        {
            try
            {
                DataPackageView view = Clipboard.GetContent();
                if (view == null)
                {
                    return null;
                }
                if (view.Contains("PNG"))
                {
                    object png = await view.GetDataAsync("PNG");
                    if (png is IRandomAccessStream pras)
                    {
                        using (pras)
                        using (Stream src = pras.AsStreamForRead())
                        {
                            return await readBounded(src, cap);
                        }
                    }
                }
                if (!view.Contains(StandardDataFormats.Bitmap))
                {
                    return null;
                }
                RandomAccessStreamReference reference = await view.GetBitmapAsync();
                using (IRandomAccessStreamWithContentType ras = await reference.OpenReadAsync())
                using (Stream src = ras.AsStreamForRead())
                {
                    return await readBounded(src, cap);
                }
            }
            catch (Exception e)
            {
                Logging.warn("Paste image: the clipboard could not be read (" + e.GetType().Name + ")");
            }
            return null;
        }

        /** At most cap + 1 bytes; above cap → TooBig; nothing → null. */
        private static async Task<byte[]?> readBounded(Stream src, long cap)
        {
            using (MemoryStream ms = new MemoryStream())
            {
                byte[] buf = new byte[81920];
                long left = cap + 1;
                while (left > 0)
                {
                    int n = await src.ReadAsync(buf, 0, (int)Math.Min(buf.Length, left));
                    if (n <= 0)
                    {
                        break;
                    }
                    ms.Write(buf, 0, n);
                    left -= n;
                }
                if (ms.Length > cap)
                {
                    return TooBig;
                }
                return ms.Length > 0 ? ms.ToArray() : null;
            }
        }
    }
}
