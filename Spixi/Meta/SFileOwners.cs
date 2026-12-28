using IXICore.Meta;
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;

namespace SPIXI.Meta;

/* WHICH MESSAGE WROTE A FILE OF THE DOWNLOADS FOLDER. The name of a deleted file is used again, so a path alone does not say whose file lies
 * there; a file that the user edited has another size than its message says. The last message that wrote the name owns it, whatever the size
 * is now. One value in the store that no backup takes (SLocalOnlyStore): "<mark of the name>|<message id>", oldest first, the oldest goes at
 * CAP. The mark is a cut hash of the NAME (a peer can put any sign into it), never of the content. No address. Any thread; never throws. */
public static class SFileOwners
{
    private const string KEY = "file_owners";
    public const int CAP = 1024;
    private static readonly object gate = new object();

    /** The name as the disk compares it: Windows, iPhone and Mac take two cases of a name as one file. */
    private static string mark(string leaf)
    {
        bool folds = OperatingSystem.IsWindows() || OperatingSystem.IsMacCatalyst() || OperatingSystem.IsIOS();
        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(folds ? leaf.ToLowerInvariant() : leaf)), 0, 12) + "|";
    }

    /** `id` (hex) wrote the file of this name; `sure` = a transfer ended here, else the first word stays. */
    public static void wrote(string leaf, string id, bool sure)
    {
        try
        {
            lock (gate)
            {
                string m = mark(leaf);
                List<string> all = SAppDeclines.parse(SLocalOnlyStore.get(KEY));
                if (!sure && all.Exists(e => e.StartsWith(m, StringComparison.Ordinal))) return;
                all.RemoveAll(e => e.StartsWith(m, StringComparison.Ordinal));
                all.Add(m + id);
                SLocalOnlyStore.setDeferred(KEY, SAppDeclines.serialize(all, CAP));
            }
        }
        catch (Exception e) { Logging.warn("SFileOwners.wrote failed: " + e.GetType().Name); }
    }

    public static bool owns(string leaf, string id)
    {
        try { lock (gate) return SAppDeclines.parse(SLocalOnlyStore.get(KEY)).Contains(mark(leaf) + id); }
        catch (Exception e) { Logging.warn("SFileOwners.owns failed: " + e.GetType().Name); return false; }
    }

    public static void clear() { lock (gate) SLocalOnlyStore.setDeferred(KEY, null); }
}
