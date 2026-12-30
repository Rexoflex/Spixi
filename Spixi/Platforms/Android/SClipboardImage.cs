using Android.Content;
using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using System;
using System.IO;
using System.Threading.Tasks;

namespace Spixi
{
    /* Reads ONE image from the clipboard (`ixian:pasteImage`): only when the user pasted into the message field and the page saw an image type there;
     * the page never reads the bytes. It takes the first item with a content uri of an image type and reads at most cap + 1 bytes of it. No path is
     * kept, and nothing else on the clipboard is read. null = no image (the page hears `clipboardEmpty`). Called on the main thread. The log gets the
     * type of an exception only. Never throws. */
    public static class SClipboardImage
    {
        /** The answer "larger than the cap": one fixed object, so the bytes that were read are not handed on. The caller compares the reference. */
        public static readonly byte[] TooBig = new byte[1];

        /* The clip (a uri and its type) is read on the calling thread, the stream of the image off the UI thread. */
        public static async Task<byte[]?> readAsync(long cap)
        {
            try
            {
                Context ctx = Platform.AppContext;
                ClipboardManager? cm = (ClipboardManager?)ctx.GetSystemService(Context.ClipboardService);
                ClipData? clip = cm?.PrimaryClip;
                if (clip == null)
                {
                    return null;
                }
                Android.Net.Uri? image = null;
                for (int i = 0; i < clip.ItemCount && image == null; i++)
                {
                    Android.Net.Uri? uri = clip.GetItemAt(i)?.Uri;
                    if (uri == null)
                    {
                        continue;
                    }
                    string? type = ctx.ContentResolver?.GetType(uri);
                    if (type != null && type.StartsWith("image/", StringComparison.OrdinalIgnoreCase))
                    {
                        image = uri;
                    }
                }
                if (image == null)
                {
                    return null;
                }
                Android.Net.Uri found = image;
                return await Task.Run(() =>
                {
                    using (Stream? src = ctx.ContentResolver?.OpenInputStream(found))
                    {
                        if (src == null)
                        {
                            return null;
                        }
                        using (MemoryStream ms = SFilePicker.readBounded(src, cap))
                        {
                            return ms.Length > cap ? TooBig : ms.ToArray();
                        }
                    }
                });
            }
            catch (Exception e)
            {
                Logging.warn("Paste image: the clipboard could not be read (" + e.GetType().Name + ")");
            }
            return null;
        }
    }
}
