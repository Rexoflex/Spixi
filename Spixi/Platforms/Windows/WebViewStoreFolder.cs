using IXICore.Meta;
using SPIXI;
using SPIXI.Meta;
using System;
using System.IO;

namespace Spixi.Platforms.Windows;

/* The one data store of every WebView on Windows. Switch WinStoreFolder ON: a folder per account under local app data,
 * named by the id file in the data folder, given to WebView2 by the process variable that every default environment
 * reads (set before the first WebView, so no environment is made without it). OFF, or a set-up that fails: the variable
 * is not ours and WebView2 keeps its default beside Spixi.exe. Every path is built here from the data folder, two system
 * folders and fixed names (WebViewStoreRules); the log holds fixed words only, never a path or the id. */
public static class WebViewStoreFolder
{
    private static readonly StoreVarGuard guard = new(() => Environment.GetEnvironmentVariable(WebViewStoreRules.Variable), v => Environment.SetEnvironmentVariable(WebViewStoreRules.Variable, v));
    private static bool started;
    private static string? inUse;   // the store folder of this run (the new folder or the old store), for the wipe

    /** True when this process set the variable (the guard owns a folder). */
    internal static bool owned => guard.Owned != null;
    private static string localAppData => Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
    private static string idFile => Path.Combine(Config.spixiUserFolder, WebViewStoreRules.IdFileName);

    /** The first call in the process sets the store up and logs ONE line; every later call only puts the variable back.
     *  Never throws. */
    public static void ensure()
    {
        lock (guard)
        {
            if (started) { guard.reassert(); return; }
            started = true;
            inUse = WebViewStoreRules.oldStore(AppContext.BaseDirectory);
            try { Logging.info(WinStoreFlags.WinStoreFolder ? setUp() : WebViewStoreRules.lineOld); } catch (Exception) { }   // OFF: nothing set, a user's own variable stays
        }
    }

    /** Switch ON: the id → the folder → the folder made → the variable LAST (a throw before it sets nothing). Any throw: the
     *  variable removed, so WebView2 uses the store beside Spixi.exe. Returns the line to log. */
    private static string setUp()
    {
        try
        {
            string folder = WebViewStoreRules.folder(localAppData, readIdFile() ?? writeNewId()) ?? throw new DirectoryNotFoundException();
            Directory.CreateDirectory(folder);
            guard.own(folder);
            inUse = folder;
            return WebViewStoreRules.lineNew;
        }
        catch (Exception ex) { Environment.SetEnvironmentVariable(WebViewStoreRules.Variable, null); return WebViewStoreRules.failedLine(ex); }
    }

    /** A new id written over the file (tmp, then a replacing move). A failed write throws: no id without a file, so no store
     *  that the next start cannot find. */
    private static string writeNewId()
    {
        string id = WebViewStoreRules.newId(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16)), tmp = idFile + ".tmp";
        File.WriteAllText(tmp, id);
        File.Move(tmp, idFile, true);
        return id;
    }

    /** The id in the file, or null: absent, unreadable, longer than IdMaxBytes or not an id. Never writes. */
    private static string? readIdFile()
    {
        try { var f = new FileInfo(idFile); return f.Exists && f.Length <= WebViewStoreRules.IdMaxBytes ? WebViewStoreRules.readId(File.ReadAllText(idFile)) : null; }
        catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { return null; }
    }

    /** Starts another program without the variable: the started program must not inherit this store. */
    public static void launch(Action start) => guard.launch(start);

    /** "Delete all data": deletes the store folder this run does NOT use (an earlier build's or the other switch
     *  position's). Only wipeTargets' paths; each delete in its own try; the log holds the exception type only. Never throws. */
    public static void wipeOtherStores()
    {
        try
        {
            foreach (string path in WebViewStoreRules.wipeTargets(inUse, guard.Owned ?? WebViewStoreRules.folder(localAppData, readIdFile()), WebViewStoreRules.oldStore(AppContext.BaseDirectory), localAppData, AppContext.BaseDirectory, true))
            {
                try { if (Directory.Exists(path)) Directory.Delete(path, true); } catch (Exception ex) { Logging.error("wipe: page store threw: " + ex.GetType().Name); }
            }
        }
        catch (Exception) { }
    }
}
