using System;
using System.IO;

namespace SPIXI;

/* The app's own page files in the user folder (Windows: the WebViews load them from there). After each start they are the files of the app,
 * byte for byte: a size and a time do not say what is in a file. Pure (tests: scripts/csh/RevFix6Tests.cs). */
public static class PageFiles
{
    /** `there` is a plain file with exactly the bytes of `ours`; one that cannot be read is not. */
    public static bool same(string ours, string there)
    {
        try
        {
            FileInfo f = new FileInfo(there);
            return f.Exists && f.LinkTarget == null && f.Length == new FileInfo(ours).Length && File.ReadAllBytes(ours).AsSpan().SequenceEqual(File.ReadAllBytes(there));
        }
        catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { return false; }
    }

    /** Puts our file there. One that cannot be written over (read-only, a link, no right to write into it) goes first. */
    public static void put(string ours, string there)
    {
        try
        {
            if (new FileInfo(there).LinkTarget != null) throw new IOException();
            File.Copy(ours, there, true);
        }
        catch (Exception e) when (e is IOException || e is UnauthorizedAccessException)
        {
            FileInfo old = new FileInfo(there);
            if (old.Exists && old.LinkTarget == null) old.Attributes = FileAttributes.Normal;
            old.Delete();
            File.Copy(ours, there, true);
        }
    }
}
