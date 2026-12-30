using Android.Graphics;
using System;
using System.IO;

namespace Spixi
{
/* Small pictures, made off the UI thread. makeJpeg: the preview for a tile, a square from the middle, about maxPx on a side, JPEG. The decode is
 * bounded: the bitmap in full size is never made, so many large photos cannot use up the memory. The path comes from the app (its own file, or the
 * one that the picker gave), never from a page. ⚠ The caller tests the size and the first bytes of the file (ImageSniff.looksLikeImage) before it
 * calls. Anything unexpected = null (the tile keeps its icon). The EXIF rotation is not applied to a tile here (iOS and Mac apply it), so a photo can
 * lie on its side on a tile. */
    public static class SThumbnail
    {
        private const int MaxLongSide = 2048;

        public static byte[]? makeJpeg(string path, int maxPx)
        {
            try
            {
                BitmapFactory.Options bounds = new BitmapFactory.Options { InJustDecodeBounds = true };
                BitmapFactory.DecodeFile(path, bounds);
                if (bounds.OutWidth <= 0 || bounds.OutHeight <= 0)
                {
                    return null;
                }
                int sample = 1;
                // The SHORT side stays ≥ maxPx, except when the limit of the LONG side asks for more: a very long strip is not decoded in full size.
                while ((bounds.OutWidth / (sample * 2) >= maxPx && bounds.OutHeight / (sample * 2) >= maxPx)
                    || Math.Max(bounds.OutWidth, bounds.OutHeight) / sample > MaxLongSide)
                {
                    sample *= 2;
                }
                using Bitmap? decoded = BitmapFactory.DecodeFile(path, new BitmapFactory.Options { InSampleSize = sample });
                if (decoded == null)
                {
                    return null;
                }
                int side = Math.Min(decoded.Width, decoded.Height);
                using Bitmap square = Bitmap.CreateBitmap(decoded, (decoded.Width - side) / 2, (decoded.Height - side) / 2, side, side);
                int target = Math.Min(maxPx, side);
                using Bitmap scaled = Bitmap.CreateScaledBitmap(square, target, target, true);
                using MemoryStream ms = new MemoryStream();
                if (!scaled.Compress(Bitmap.CompressFormat.Jpeg!, 60, ms))
                {
                    return null;
                }
                return ms.ToArray();
            }
            catch (Exception)
            {
                return null;
            }
        }

        /* The picture for the full-screen viewer, and the encoder of the photos that the chat sends. As makeJpeg, with these differences: the whole
         * picture (no crop), the long edge scaled to ≤ maxEdge, and the EXIF rotation applied here (BitmapFactory ignores it). A photo that is larger
         * than maxEdge is decoded with a LONG side ≥ maxEdge and ≤ 2 × maxEdge (PhotoRules.decodeSample). JPEG q82. Bitmap.Compress writes no
         * metadata, so no EXIF and no place leaves with a photo. Not on the UI thread. The path and the test of the file: as makeJpeg. Anything
         * unexpected = null. */
        public static byte[]? makeViewerJpeg(string path, int maxEdge)
        {
            return makeViewerJpeg(path, maxEdge, null);
        }

        /* The same, with `derive`: called one time, after the picture is encoded, with a function `scaled(edge)` that makes a smaller JPEG of THIS
         * bitmap (long edge ≤ edge, q82, no metadata). The media send makes its preview pictures with it, so the photo is decoded one time only.
         * `scaled` works only inside `derive` (the bitmap is released after it) and gives null on a failure. A `derive` that throws does not spoil
         * the picture. */
        public static byte[]? makeViewerJpeg(string path, int maxEdge, Action<Func<int, byte[]?>>? derive)
        {
            try
            {
                if (maxEdge <= 0)
                {
                    return null;
                }
                BitmapFactory.Options bounds = new BitmapFactory.Options { InJustDecodeBounds = true };
                BitmapFactory.DecodeFile(path, bounds);
                if (bounds.OutWidth <= 0 || bounds.OutHeight <= 0)
                {
                    return null;
                }
                int longSide = Math.Max(bounds.OutWidth, bounds.OutHeight);
                /* For a larger photo the decoded long side is ≥ maxEdge and ≤ 2 × maxEdge. The Math.Min below never scales a smaller one UP. */
                int sample = SPIXI.PhotoRules.decodeSample(longSide, maxEdge);
                /* Not a `using`: the decoded bitmap is released as soon as `oriented` is there, so the two do not live together while `derive` runs.
                 * The finally covers each early return. */
                Bitmap? decoded = BitmapFactory.DecodeFile(path, new BitmapFactory.Options { InSampleSize = sample });
                try
                {
                    if (decoded == null || decoded.Width <= 0 || decoded.Height <= 0)
                    {
                        return null;
                    }
                    int dw = decoded.Width;
                    int dh = decoded.Height;
                    double scale = Math.Min(1.0, (double)maxEdge / Math.Max(dw, dh));
                    int tw = Math.Max(1, (int)Math.Round(dw * scale));
                    int th = Math.Max(1, (int)Math.Round(dh * scale));
                    using Matrix m = new Matrix();
                    m.PostScale((float)tw / dw, (float)th / dh);
                    applyOrientation(m, exifOrientation(path));
                    // CreateBitmap maps the whole bitmap through the matrix and re-anchors the result at (0, 0)
                    using Bitmap oriented = Bitmap.CreateBitmap(decoded, 0, 0, dw, dh, m, true);
                    using MemoryStream ms = new MemoryStream();
                    if (!oriented.Compress(Bitmap.CompressFormat.Jpeg!, 82, ms))
                    {
                        return null;
                    }
                    byte[] picture = ms.ToArray();
                    /* Release the decode before `derive` works on `oriented`. ⚠ Bitmap.createBitmap gives the SOURCE itself back when nothing has to
                     * change (no scale, no rotation): then `oriented` IS `decoded` and must live on; the finally releases it after `derive`. Recycle
                     * frees the pixels now, not at the next garbage collection. */
                    if (!ReferenceEquals(oriented, decoded) && !oriented.Equals(decoded))   // the peer, then the Java object
                    {
                        decoded.Recycle();
                        decoded.Dispose();
                        decoded = null;
                    }
                    if (derive != null)
                    {
                        try
                        {
                            derive((edge) => scaledJpeg(oriented, edge));
                        }
                        catch (Exception)
                        {
                        }
                    }
                    return picture;
                }
                finally
                {
                    decoded?.Dispose();
                }
            }
            catch (Exception)
            {
                return null;
            }
        }

        /** A JPEG q82 of `bmp` with its long edge ≤ edge; the shape is kept, and it is never scaled up. A large step goes by halves first, then one
         *  step to the size: one large step would give a coarse picture. The bitmaps in between are released. null on a failure. */
        private static byte[]? scaledJpeg(Bitmap bmp, int edge)
        {
            Bitmap? cur = null;
            try
            {
                if (edge <= 0 || bmp.Width <= 0 || bmp.Height <= 0)
                {
                    return null;
                }
                int w = bmp.Width;
                int h = bmp.Height;
                double scale = Math.Min(1.0, (double)edge / Math.Max(w, h));
                int tw = Math.Max(1, (int)Math.Round(w * scale));
                int th = Math.Max(1, (int)Math.Round(h * scale));
                Bitmap src = bmp;
                while (src.Width / 2 >= tw && src.Height / 2 >= th)   // the last step is smaller than 2:1
                {
                    Bitmap half = Bitmap.CreateScaledBitmap(src, Math.Max(1, src.Width / 2), Math.Max(1, src.Height / 2), true)!;
                    cur?.Dispose();   // the previous halving (never `bmp`)
                    cur = half;
                    src = half;
                }
                // already the target size → encode it as it is (never a CreateScaledBitmap that may answer `src` itself)
                bool own = src.Width != tw || src.Height != th;
                Bitmap target = own ? Bitmap.CreateScaledBitmap(src, tw, th, true)! : src;
                using MemoryStream ms = new MemoryStream();
                bool ok;
                try
                {
                    ok = target.Compress(Bitmap.CompressFormat.Jpeg!, 82, ms);
                }
                finally
                {
                    if (own)
                    {
                        target.Dispose();
                    }
                }
                return ok ? ms.ToArray() : null;
            }
            catch (Exception)
            {
                return null;
            }
            finally
            {
                cur?.Dispose();
            }
        }

        /** The EXIF orientation (1–8) of a file; 1 when there is none or it cannot be read (PNG, GIF, a broken header). */
        private static int exifOrientation(string path)
        {
            try
            {
                using global::Android.Media.ExifInterface exif = new global::Android.Media.ExifInterface(path);
                int o = exif.GetAttributeInt("Orientation", 1);   // = ExifInterface.TAG_ORIENTATION; 1 = ORIENTATION_NORMAL
                return o >= 1 && o <= 8 ? o : 1;
            }
            catch (Exception)
            {
                return 1;
            }
        }

        /** Post-concatenate the display transform of EXIF orientation `o` (the ExifInterface ORIENTATION_* table). */
        private static void applyOrientation(Matrix m, int o)
        {
            switch (o)
            {
                case 2: m.PostScale(-1f, 1f); break;                       // FLIP_HORIZONTAL
                case 3: m.PostRotate(180f); break;                         // ROTATE_180
                case 4: m.PostScale(1f, -1f); break;                       // FLIP_VERTICAL
                case 5: m.PostRotate(90f); m.PostScale(-1f, 1f); break;    // TRANSPOSE
                case 6: m.PostRotate(90f); break;                          // ROTATE_90
                case 7: m.PostRotate(-90f); m.PostScale(-1f, 1f); break;   // TRANSVERSE
                case 8: m.PostRotate(-90f); break;                         // ROTATE_270
                default: break;                                            // NORMAL / UNDEFINED
            }
        }
    }
}
