/* "Send log" of the Developer page: one zip with every part of the log. Ixian-Core rolls ixian.log at each start and at Config.maxLogSize: the older parts are
 * ixian.0.log (the newest of them), ixian.1.log, … (Meta/Logging.cs roll). No MAUI type: scripts/csh/LogPartsTests.cs runs it. */
using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text.RegularExpressions;

namespace SPIXI;

public static class LogParts
{
    /** One fixed name, so one copy at most stays on the device; it is in the lists of what a system backup leaves out. One dot only: the save window of Windows
     *  offers the name without its last ending, and with ".log" at its end it could keep that as the ending. */
    public const string ZipName = "spixi-log.zip";
    /** The copy of the versions before this one. */
    public const string OldCopy = "spixi-log.txt";

    /** The names in `folder`, the current log first, then the older parts from new to old. */
    public static List<string> names(string folder) =>
        Directory.GetFiles(folder, "ixian*").Select(f => Path.GetFileName(f)!).Where(n => Regex.IsMatch(n, @"^ixian(\.[0-9]{1,3})?\.log$"))
            .OrderBy(n => n == "ixian.log" ? -1 : int.Parse(n.Split('.')[1])).ToList();

    /** Makes `<folder>/spixi-log.zip` new; its path, or null when no part could be read. A part is read whole BEFORE it goes into the zip, open for others, so
     *  the logger goes on writing and a part that fails leaves nothing half in the zip; `leftOut` gets its name and the type of the error. */
    public static string? zip(string folder, Action<string, string> leftOut)
    {
        string path = Path.Combine(folder, ZipName);
        try { File.Delete(Path.Combine(folder, OldCopy)); } catch (Exception) { }   // the next tap tries again
        int parts = 0;
        try
        {
            using ZipArchive archive = new(new FileStream(path, FileMode.Create, FileAccess.Write, FileShare.Read), ZipArchiveMode.Create);
            foreach (string name in names(folder))
            {
                using MemoryStream whole = new();
                try
                {
                    using FileStream part = new(Path.Combine(folder, name), FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
                    part.CopyTo(whole);
                }
                catch (Exception e) when (e is IOException || e is UnauthorizedAccessException) { leftOut(name, e.GetType().Name); continue; }
                using Stream entry = archive.CreateEntry(name).Open();
                entry.Write(whole.GetBuffer(), 0, (int)whole.Length);
                parts++;
            }
        }
        catch (Exception)   // the zip itself could not be written (a full disk): its half must not keep the disk full; the caller logs the error
        {
            try { File.Delete(path); } catch (Exception) { }
            throw;
        }
        if (parts > 0) return path;
        File.Delete(path);
        return null;
    }
}
