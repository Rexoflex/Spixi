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

    /** Puts our file there: a whole copy beside it first, then it takes the place, also of a read-only file or a link. */
    public static void put(string ours, string there)
    {
        string fresh = there + ".new";
        File.Delete(fresh);
        File.Copy(ours, fresh); File.SetAttributes(fresh, FileAttributes.Normal);   // a copy takes "read-only" along
        FileInfo old = new FileInfo(there);
        if (old.LinkTarget != null) old.Delete();
        else if (old.Exists) old.Attributes = FileAttributes.Normal;
        File.Move(fresh, there, true);
    }
}
