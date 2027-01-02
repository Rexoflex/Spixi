using System;
using System.Collections.Generic;
using System.IO;

namespace SPIXI;

/* The rules of the one WebView data store on Windows (Platforms/Windows/WebViewStoreFolder.cs): the id, the folder, the
 * folders "Delete all data" deletes, the fixed log words. Pure: no MAUI and no Core type (scripts/csh compiles this file).
 * Every path is built here from a system folder and fixed names; a text that is not an id never reaches a path. */
internal static class WebViewStoreRules
{
    public const string Variable = "WEBVIEW2_USER_DATA_FOLDER";   // read by every default WebView2 environment
    public const string IdFileName = "webview-store.id";          // in Config.spixiUserFolder
    public const string OldStoreName = "Spixi.exe.WebView2";      // the WebView2 default beside Spixi.exe
    public const int IdMaxBytes = 64;                             // a longer id file is not read
    public const string lineNew = "[WVSTORE] folder=new", lineOld = "[WVSTORE] folder=old";

    /** The exception TYPE only: its message can carry a path. */
    public static string failedLine(Exception ex) => "[WVSTORE] folder=failed (" + ex.GetType().Name + ")";

    /** Exactly 32 characters 0-9 a-f (lower case), nothing else. */
    public static bool isId(string? s) => s != null && System.Text.RegularExpressions.Regex.IsMatch(s, "^[0-9a-f]{32}\\z");

    /** The text without leading / trailing white space when that is an id, else null. */
    public static string? readId(string? text) => isId(text?.Trim()) ? text!.Trim() : null;

    /** 16 random bytes → 32 lower-case hex characters; any other length throws. */
    public static string newId(byte[] random) => random?.Length == 16 ? Convert.ToHexString(random).ToLowerInvariant() : throw new ArgumentException("an id takes 16 bytes");

    public static string? root(string? localAppData) => rooted(localAppData) ? Path.Combine(localAppData!, SPIXI.Meta.AppEdition.DataFolder, "WebView2") : null;
    public static string? folder(string? localAppData, string? id) => root(localAppData) is string r && isId(id) ? Path.Combine(r, id!) : null;
    public static string? oldStore(string? baseDirectory) => rooted(baseDirectory) ? Path.Combine(baseDirectory!, OldStoreName) : null;

    /** True only when path is strictly below parent (both made full, trailing separators removed); equal, a `..` that
     *  leaves, a sibling with the same prefix (…\WebView2x) and any throw → false. */
    public static bool isInside(string? path, string? parent, bool ignoreCase)
    {
        if (!rooted(path) || !rooted(parent)) return false;
        try { string p = full(path!), q = full(parent!); q = Path.EndsInDirectorySeparator(q) ? q : q + Path.DirectorySeparatorChar; return p.Length > q.Length && p.StartsWith(q, cmp(ignoreCase)); }
        catch (Exception) { return false; }
    }

    /** The store folders "Delete all data" deletes: newFolder only inside root(localAppData), oldFolder only when it is
     *  oldStore(baseDirectory) inside baseDirectory; never the one in use. inUse unknown, or any throw → nothing. */
    public static List<string> wipeTargets(string? inUse, string? newFolder, string? oldFolder, string? localAppData, string? baseDirectory, bool ignoreCase)
    {
        var list = new List<string>();
        if (!rooted(inUse)) return list;
        try
        {
            if (isInside(newFolder, root(localAppData), ignoreCase) && !same(newFolder, inUse, ignoreCase)) list.Add(full(newFolder!));
            if (same(oldFolder, oldStore(baseDirectory), ignoreCase) && isInside(oldFolder, baseDirectory, ignoreCase) && !same(oldFolder, inUse, ignoreCase)) list.Add(full(oldFolder!));
        }
        catch (Exception) { list.Clear(); }
        return list;
    }

    private static StringComparison cmp(bool ignoreCase) => ignoreCase ? StringComparison.OrdinalIgnoreCase : StringComparison.Ordinal;
    private static bool same(string? a, string? b, bool ignoreCase) => rooted(a) && rooted(b) && string.Equals(full(a!), full(b!), cmp(ignoreCase));
    private static bool rooted(string? p) => !string.IsNullOrEmpty(p) && Path.IsPathFullyQualified(p);
    private static string full(string p) => Path.TrimEndingDirectorySeparator(Path.GetFullPath(p));
}

/* The process variable around the start of another program. WebView2 reads it when an environment is made, and every
 * program this process starts inherits it: a launch removes it while the program starts, then puts it back. Only the
 * value this process set is touched (a user's own value, a failed set-up, the switch OFF: nothing). UI thread only (every
 * caller is a navigation handler): no lock. Not closed: an environment that starts INSIDE the launch (a message pumped
 * by the shell call) gets the default store; a WebView made there puts the variable back (reassert), and the started
 * program may then inherit it. The two calls are injected so that scripts/csh tests a fake environment. */
internal sealed class StoreVarGuard(Func<string?> get, Action<string?> set)
{
    /** The folder this process set, or null. */
    public string? Owned { get; private set; }

    public void own(string folder) { set(folder); Owned = folder; }

    /** Every new WebView: the variable is ours again (the store wins over a launch that runs at the same time). */
    public void reassert() { if (Owned != null && get() != Owned) set(Owned); }

    public void launch(Action start)
    {
        string? o = Owned;
        if (o == null || get() != o) { start(); return; }   // not ours (OFF, failed, a user's value, a nested launch)
        set(null);
        try { start(); } finally { set(o); }
    }
}

/* "Delete all data", the WebView store step: on Windows the store folder this run does not use is deleted
 * (WebViewStoreFolder.wipeOtherStores, which never throws); elsewhere, and in scripts/csh, nothing. */
internal static class WebViewStoreWipe
{
    internal static void run()
    {
#if WINDOWS
        global::Spixi.Platforms.Windows.WebViewStoreFolder.wipeOtherStores();
#endif
    }
}
