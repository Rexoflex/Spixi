// The Mac compiles this file too (Spixi.csproj, target SpixiMacUsesAppleWebViewHandler): a change here changes both.
using Foundation;
using IXICore.Meta;
using System;
using System.Threading.Tasks;
using UIKit;

namespace Spixi
{
    /* Reads ONE image from the general pasteboard (`ixian:pasteImage`): only when the user pasted into the message field and the page saw an image
     * type there; the page never reads the bytes. The system can ask the user first ("Allow Paste"). The bytes are taken as they are when the
     * pasteboard has one of the types below; else the UIImage is made into a PNG. null = no image (the page hears `clipboardEmpty`). Called on the
     * main thread. The log gets the type of an exception only. Never throws. */
    public static class SClipboardImage
    {
        /** The answer "larger than the cap", without a buffer of that size: the caller compares the reference. */
        public static readonly byte[] TooBig = new byte[1];

        /* No public.tiff: ImageSniff does not know TIFF, so it would only fail later. A pasteboard with a TIFF alone goes the way of the UIImage
         * below. */
        private static readonly string[] types = { "public.heic", "public.jpeg", "public.png", "com.compuserve.gif" };

        /* The pasteboard is read on the calling (UI) thread. The PNG of a UIImage and the copy out of NSData are made off it. Above the cap → TooBig. */
        public static async Task<byte[]?> readAsync(long cap)
        {
            try
            {
                UIPasteboard pb = UIPasteboard.General;
                if (!pb.HasImages)
                {
                    return null;
                }
                NSData? data = null;
                foreach (string t in types)
                {
                    data = pb.DataForPasteboardType(t);
                    if (data != null && data.Length > 0)
                    {
                        break;
                    }
                    data = null;
                }
                UIImage? img = data == null ? pb.Image : null;
                if (data == null && img == null)
                {
                    return null;
                }
                NSData? typed = data;
                return await Task.Run(() =>
                {
                    NSData? d = typed;
                    try
                    {
                        if (d == null && img != null)
                        {
                            d = img.AsPNG();
                        }
                        if (d == null || d.Length == 0)
                        {
                            return null;
                        }
                        if ((long)d.Length > cap)
                        {
                            return TooBig;
                        }
                        return d.ToArray();
                    }
                    finally
                    {
                        img?.Dispose();
                    }
                });
            }
            catch (Exception e)
            {
                Logging.warn("Paste image: the pasteboard could not be read (" + e.GetType().Name + ")");
            }
            return null;
        }
    }
}
