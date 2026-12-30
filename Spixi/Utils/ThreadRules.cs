/* The threads of one 1:1 chat — the PURE half. A thread is the channel number that every message has; 0 is the main chat. Core
 * keeps a history for each number, takes any number from anybody and has one unread count per contact; this list adds what Core
 * does not know: which numbers there are, their names, what is unread in each, the one that the user had open last. The number is
 * the contact's choice, so the list is bounded: past Max the one that was quiet for longest goes out of it. Its messages stay on
 * the disk, its unread ones stay counted (`rest`), and the page can still list it (order). Core's count stays the total: the main
 * chat has what the others do not have. No MAUI, no Core type: scripts/csh runs it (ThreadTests.cs). SThreads.cs keeps the lists. */
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.Json;

namespace SPIXI;

public sealed class ThreadRow
{
    public int n;
    public string name = "";   // the user's own first words in it, "" = none yet; never a text of the contact
    public int unread;
    public long at;            // Core's receivedTimestamp of its newest message (seconds)
    public bool mine;          // the user wrote in it: a mark of an own message is looked for only in these
}

public sealed class ThreadList
{
    public const int Max = 200, NameMax = 60, PageSize = 100;
    /** Numbers of new threads are seconds since 2026-01-01, so that one is never used twice with a contact, also after "Clear chat" or a
     *  removal of the contact took this list away. An int holds them until 2094. */
    public const long NumberEpoch = 1767225600;

    public readonly List<ThreadRow> rows = new List<ThreadRow>();   // never the main chat
    public int open, top, rest;
    public int? notice;        // the thread of the last notification that was shown, until the user saw it

    public ThreadRow? row(int n) => rows.Find(r => r.n == n);

    private int others => rest + rows.Sum(r => r.unread);

    /** The unread messages of one thread, `total` = Core's count of the contact. */
    public int unreadOf(int n, int total) => n == 0 ? Math.Max(0, total - others) : row(n)?.unread ?? 0;

    /** Core's count went under the sum of the threads: somebody set the whole contact to "read". */
    public bool settle(int total)
    {
        if (total >= others) return false;
        rest = 0;
        foreach (ThreadRow r in rows) r.unread = 0;
        return true;
    }

    /** A new message in `n`; `words` = the text of an own text message, else null; `waits` = what is unread in a thread that had left the list. */
    public void arrived(int n, long at, bool own, string? words, int waits = 0)
    {
        if (n == 0) return;
        ThreadRow r = row(n) ?? back(n, waits);
        r.at = Math.Max(r.at, at);
        r.mine |= own;
        if (r.name.Length == 0 && words != null) r.name = nameOf(words);
    }

    /** One more unread message in `n`; the caller raises Core's count by one, too. */
    public void count(int n) { ThreadRow? r = row(n); if (r != null) r.unread++; }

    /** The user sees thread `n` now: → Core's new count. */
    public int seen(int n, int total)
    {
        settle(total);
        int left = Math.Max(0, total - unreadOf(n, total));
        ThreadRow? r = row(n);
        if (r != null) r.unread = 0;
        if (notice == n) notice = null;
        return left;
    }

    /** `n` is on the page now. A thread that had left the list comes back into it with its own unread messages. */
    public void opened(int n, Func<(long at, int unread, bool mine)> look)
    {
        open = n;
        if (n == 0 || row(n) != null) return;
        (long at, int unread, bool mine) = look();
        ThreadRow r = back(n, unread);
        r.at = at; r.mine = mine;
    }

    private ThreadRow back(int n, int waits)
    {
        ThreadRow r = add(n);
        r.unread = Math.Min(waits, rest);
        rest -= r.unread;
        return r;
    }

    /** The thread that a chat opens on: the one of the notification that was tapped (its message still waits), else the one that was open last. */
    public int openOn(bool fromNotice, int total) => fromNotice && notice is int n && unreadOf(n, total) > 0 ? n : row(open) != null ? open : 0;

    /** The number of a new thread: above 0, above each number that is known here, never one of the disk (`used`). */
    public int fresh(long nowSec, Func<int, bool> used)
    {
        long n = Math.Max(1, Math.Max(nowSec - NumberEpoch, top + 1L));
        while (n < int.MaxValue && (row((int)n) != null || used((int)n))) n++;
        return (int)Math.Min(n, int.MaxValue);
    }

    private ThreadRow add(int n)
    {
        if (rows.Count >= Max)
        {
            ThreadRow quiet = rows.Where(r => r.n != open).OrderBy(r => r.unread > 0).ThenBy(r => r.mine).ThenBy(r => r.at).First();
            rest += quiet.unread;
            rows.Remove(quiet);
        }
        ThreadRow made = new ThreadRow { n = n };
        rows.Add(made);
        if (n > top && n < 2000000000) top = n;   // a huge number of the contact does not use up the room above it
        return made;
    }

    /** The numbers in the order of the panel: the listed ones, the newest first, then those that are on the disk only. */
    public List<int> order(IEnumerable<int> disk) =>
        rows.OrderByDescending(r => r.at).Select(r => r.n).Concat(disk.Where(n => n != 0 && row(n) == null).OrderByDescending(n => n)).ToList();

    /** One line of plain text, at most `max` characters as a reader counts them; no control or direction characters. */
    public static string nameOf(string words, int max = NameMax)
    {
        StringBuilder line = new StringBuilder();
        foreach (Rune c in words.EnumerateRunes())
        {
            if (line.Length >= 1000) break;
            System.Globalization.UnicodeCategory k = Rune.GetUnicodeCategory(c);
            if (Rune.IsWhiteSpace(c) || k == System.Globalization.UnicodeCategory.Control) { if (line.Length > 0 && line[^1] != ' ') line.Append(' '); }
            else if (k != System.Globalization.UnicodeCategory.Format || c.Value == 0x200D) line.Append(c.ToString());
        }
        string all = line.ToString().Trim();
        System.Globalization.StringInfo cut = new System.Globalization.StringInfo(all);
        return cut.LengthInTextElements <= max ? all : cut.SubstringByTextElements(0, max).TrimEnd() + "…";
    }

    public byte[] toBytes()
    {
        using MemoryStream ms = new MemoryStream();
        using (Utf8JsonWriter w = new Utf8JsonWriter(ms))
        {
            w.WriteStartObject();
            w.WriteNumber("open", open); w.WriteNumber("top", top); w.WriteNumber("rest", rest);
            if (notice is int t) w.WriteNumber("notice", t);
            w.WriteStartArray("rows");
            foreach (ThreadRow r in rows)
            {
                w.WriteStartObject();
                w.WriteNumber("n", r.n); w.WriteString("name", r.name); w.WriteNumber("unread", r.unread); w.WriteNumber("at", r.at); w.WriteBoolean("mine", r.mine);
                w.WriteEndObject();
            }
            w.WriteEndArray();
            w.WriteEndObject();
        }
        return ms.ToArray();
    }

    /** Throws on a file that is not one of ours. */
    public static ThreadList fromBytes(byte[] file)
    {
        using JsonDocument doc = JsonDocument.Parse(file);
        JsonElement e = doc.RootElement;
        ThreadList l = new ThreadList { open = e.GetProperty("open").GetInt32(), top = e.GetProperty("top").GetInt32(), rest = Math.Max(0, e.GetProperty("rest").GetInt32()) };
        if (e.TryGetProperty("notice", out JsonElement t)) l.notice = t.GetInt32();
        foreach (JsonElement r in e.GetProperty("rows").EnumerateArray())
        {
            int n = r.GetProperty("n").GetInt32();
            if (n == 0 || l.row(n) != null || l.rows.Count >= Max) continue;
            l.rows.Add(new ThreadRow { n = n, name = r.GetProperty("name").GetString() ?? "", unread = Math.Max(0, r.GetProperty("unread").GetInt32()), at = r.GetProperty("at").GetInt64(), mine = r.GetProperty("mine").GetBoolean() });
        }
        return l;
    }
}

public static class ThreadRules
{
    public const string VerbPrefix = "ixian:threads:";

    /** Is a message of `channel` seen now: the chat's page is up and shows its thread. */
    public static bool seenNow(bool pageUp, bool everyThread, int shown, int channel) => pageUp && (!everyThread || shown == channel);

    /** Where new words of the user go. `threads` = the switch of the agent threads: a number other than 0 only to an agent chat whose
     *  contact said that it knows threads. With that switch OFF the shown thread, but never a number below 0. */
    public static int wordsTo(bool threads, bool knowsThreads, int shown) => shown > 0 && (!threads || knowsThreads) ? shown : 0;

    /** `ixian:threads:new` → "new" · `ixian:threads:list:<from>` and `ixian:threads:open:<number>` → the word and a whole number. */
    public static (string word, int n)? verb(string? url)
    {
        if (url == null || !url.StartsWith(VerbPrefix, StringComparison.Ordinal)) return null;
        string[] p = url.Substring(VerbPrefix.Length).Split(':');
        if (p.Length == 1 && p[0] == "new") return ("new", 0);
        bool whole = p.Length == 2 && int.TryParse(p[1], System.Globalization.NumberStyles.AllowLeadingSign, System.Globalization.CultureInfo.InvariantCulture, out _);
        if (!whole || (p[0] != "list" && p[0] != "open")) return ("", 0);
        int n = int.Parse(p[1], System.Globalization.CultureInfo.InvariantCulture);
        return p[0] == "list" && n < 0 ? ("", 0) : (p[0], n);
    }
}
