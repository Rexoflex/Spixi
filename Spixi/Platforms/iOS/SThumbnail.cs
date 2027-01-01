// The Mac compiles this file too (Spixi.csproj, target SpixiMacUsesAppleWebViewHandler): a change here changes both.
using CoreGraphics;
using Foundation;
using ImageIO;
using System;
using UIKit;

namespace Spixi
{
/* Small pictures, made off the UI thread. makeJpeg: the preview for a tile, a square from the middle, about maxPx on a side, JPEG. The decode is
 * bounded: the bitmap in full size is never made, so many large photos cannot use up the memory. The path comes from the app (its own file, or the
 * one that the picker gave), never from a page. ⚠ The caller tests the size and the first bytes of the file (ImageSniff.looksLikeImage) before it
 * calls. Anything unexpected = null (the tile keeps its icon). The EXIF rotation is applied (CreateThumbnailWithTransform); Android and Windows do
 * not apply it to a tile. */
    public static class SThumbnail
    {
        private const int MaxLongSide = 2048;   // the largest long edge of a viewer picture

        public static byte[]? makeJpeg(string path, int maxPx)
        {
            try
            {
                using NSUrl url = NSUrl.FromFilename(path);
                using CGImageSource? src = CGImageSource.FromUrl(url);
                if (src == null)
                {
                    return null;
                }
                CoreGraphics.CGImageProperties? props = src.GetProperties(0);   // the header first, as makeViewerJpeg: no decode above ~100 MP
                if (props != null && !SPIXI.PhotoRules.pixelsOk(props.PixelWidth ?? 0, props.PixelHeight ?? 0))
                {
                    return null;
                }
                // the LONG side is bounded; ×2 keeps the short side ≥ maxPx up to a 2:1 photo, then the crop squares it
                CGImageThumbnailOptions opts = new CGImageThumbnailOptions
                {
                    MaxPixelSize = maxPx * 2,
                    CreateThumbnailFromImageAlways = true,
                    CreateThumbnailWithTransform = true,
                    ShouldCacheImmediately = true,
                };
                using CGImage? thumb = src.CreateThumbnail(0, opts);
                if (thumb == null)
                {
                    return null;
                }
                nint side = Math.Min(thumb.Width, thumb.Height);
                using CGImage? square = thumb.WithImageInRect(new CGRect((thumb.Width - side) / 2, (thumb.Height - side) / 2, side, side));
                using UIImage image = new UIImage(square ?? thumb);
                using NSData? data = image.AsJPEG(0.6f);
                return data?.ToArray();
            }
            catch (Exception)
            {
                return null;
            }
        }

        /* The picture for the full-screen viewer, and the encoder of the photos that the chat sends. As makeJpeg, with these differences: the whole
         * picture (no crop), and the long edge is ≤ maxEdge (≤ MaxLongSide). ImageIO makes the small picture while it decodes, and
         * CreateThumbnailWithTransform applies the EXIF rotation. JPEG q82. The picture is a bare CGImage with nothing of the source, so no EXIF and
         * no place leaves with a photo.
         * Not on the UI thread. The path and the test of the file: as makeJpeg. Anything unexpected = null. */
        public static byte[]? makeViewerJpeg(string path, int maxEdge)
        {
            try
            {
                if (maxEdge <= 0)
                {
                    return null;
                }
                using NSUrl url = NSUrl.FromFilename(path);
                using CGImageSource? src = CGImageSource.FromUrl(url);
                if (src == null)
                {
                    return null;
                }
                // The size in the header first: a source above about 100 megapixels is never decoded (PhotoRules.pixelsOk).
                CoreGraphics.CGImageProperties? props = src.GetProperties(0);
                if (props != null && !SPIXI.PhotoRules.pixelsOk(props.PixelWidth ?? 0, props.PixelHeight ?? 0))
                {
                    return null;
                }
                CGImageThumbnailOptions opts = new CGImageThumbnailOptions
                {
                    MaxPixelSize = Math.Min(maxEdge, MaxLongSide),
                    CreateThumbnailFromImageAlways = true,
                    CreateThumbnailWithTransform = true,
                    ShouldCacheImmediately = true,
                };
                using CGImage? picture = src.CreateThumbnail(0, opts);
                if (picture == null)
                {
                    return null;
                }
                using UIImage image = new UIImage(picture);
                using NSData? data = image.AsJPEG(0.82f);
                return data?.ToArray();
            }
            catch (Exception)
            {
                return null;
            }
        }
    }
}
