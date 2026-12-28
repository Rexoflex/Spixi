using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;
using System.Collections.Generic;
using System.Text;

namespace SPIXI.Meta
{
    /// <summary>
    /// A set of chat rows that this device remembers: SAppDeclines, SAppJoins and SVoicePlayed are one set each.
    ///
    /// Storage: ONE string, entries `<peer address>|<message id hex>` joined by ',' (base58 and hex carry neither sign),
    /// in the order of the adds; past `cap` entries the oldest are dropped.
    /// `localOnly` says where the string is kept. The entries name PEER ADDRESSES, so a set belongs in the SLocalOnlyStore
    /// file, which no system backup takes: true. Each write there is deferred to one background write, so that no file is
    /// written on the UI thread; the first read moves a value that an older version left in the preferences. With false
    /// the string is an app preference, which a system backup does take: SAppDeclines is the one set that is kept so, and
    /// a new set takes true.
    /// Never a `spixi.*` WebView key; nothing here crosses the bridge. Log lines carry exception TYPES only. The instance
    /// members never throw; of the pure statics, `entry` throws for a null id and `serialize` / `clearInto` for a null list.
    /// </summary>
    public sealed class SPeerRows
    {
        private readonly string key;
        private readonly string name;
        private readonly int cap;
        private readonly bool localOnly;
        private readonly object gate = new object();
        private List<string>? list;
        private HashSet<string>? set;   // the same entries, for the per-row read

        /** `name` stands in the log lines. */
        public SPeerRows(string key, string name, int cap, bool localOnly)
        {
            this.key = key;
            this.name = name;
            this.cap = cap;
            this.localOnly = localOnly;
        }

        /** Pure: the entry for a row. */
        public static string entry(string peer, string msgIdHex)
        {
            return peer + "|" + msgIdHex.ToLowerInvariant();
        }

        /** Pure: parse the stored string; empty / duplicate / malformed parts are skipped (the first wins). */
        public static List<string> parse(string? raw)
        {
            List<string> l = new List<string>();
            if (string.IsNullOrEmpty(raw))
            {
                return l;
            }
            foreach (string part in raw.Split(','))
            {
                string a = part.Trim();
                int bar = a.IndexOf('|');
                if (bar <= 0 || bar == a.Length - 1 || a.IndexOf('|', bar + 1) >= 0)
                {
                    continue;
                }
                if (!l.Contains(a))
                {
                    l.Add(a);
                }
            }
            return l;
        }

        /** Pure: the stored string — the NEWEST `cap` entries kept. */
        public static string serialize(List<string> l, int cap)
        {
            StringBuilder sb = new StringBuilder();
            for (int i = Math.Max(0, l.Count - cap); i < l.Count; i++)
            {
                if (sb.Length > 0)
                {
                    sb.Append(',');
                }
                sb.Append(l[i]);
            }
            return sb.ToString();
        }

        /** Pure: drop every entry of one peer; true when any went. */
        public static bool clearInto(List<string> l, string peer)
        {
            return l.RemoveAll(x => x.StartsWith(peer + "|", StringComparison.Ordinal)) > 0;
        }

        public bool has(string? peer, string? msgIdHex)
        {
            if (string.IsNullOrEmpty(peer) || string.IsNullOrEmpty(msgIdHex))
            {
                return false;
            }
            try
            {
                lock (gate)
                {
                    load();
                    return set!.Contains(entry(peer, msgIdHex));
                }
            }
            catch (Exception e)
            {
                Logging.warn(name + ".has failed: " + e.GetType().Name);
                return false;
            }
        }

        /** Record a row; true when it was new (a repeat is a lookup, no write). */
        public bool add(string? peer, string? msgIdHex)
        {
            if (string.IsNullOrEmpty(peer) || string.IsNullOrEmpty(msgIdHex))
            {
                return false;
            }
            try
            {
                lock (gate)
                {
                    load();
                    string e = entry(peer, msgIdHex);
                    if (set!.Contains(e))
                    {
                        return false;
                    }
                    list!.Add(e);
                    set.Add(e);
                    while (list.Count > cap)
                    {
                        set.Remove(list[0]);
                        list.RemoveAt(0);
                    }
                    persist();
                    return true;
                }
            }
            catch (Exception e)
            {
                Logging.warn(name + ".add failed: " + e.GetType().Name);
                return false;
            }
        }

        /** Forget the rows of one peer (who calls it: the summary of each set). A no-op is a lookup, no write. */
        public void clear(string? peer)
        {
            if (string.IsNullOrEmpty(peer))
            {
                return;
            }
            try
            {
                lock (gate)
                {
                    load();
                    if (clearInto(list!, peer))
                    {
                        set = new HashSet<string>(list!, StringComparer.Ordinal);
                        persist();
                    }
                }
            }
            catch (Exception e)
            {
                Logging.warn(name + ".clear failed: " + e.GetType().Name);
            }
        }

        /** The account is wiped: forget every entry. */
        public void clearAll()
        {
            try
            {
                lock (gate)
                {
                    list = new List<string>();
                    set = new HashSet<string>(StringComparer.Ordinal);
                    if (localOnly)
                    {
                        SLocalOnlyStore.setDeferred(key, null);
                    }
                    Preferences.Default.Remove(key);   // with localOnly: a copy that was never moved out of the preferences goes too
                }
            }
            catch (Exception e)
            {
                Logging.warn(name + ".clearAll failed: " + e.GetType().Name);
            }
        }

        /** Tests only: drop the in-memory copy (the next read parses the stored string again, as after a restart). */
        public void resetCacheForTest()
        {
            lock (gate)
            {
                list = null;
                set = null;
            }
        }

        // under the gate
        private void persist()
        {
            string stored = serialize(list!, cap);
            if (localOnly)
            {
                SLocalOnlyStore.setDeferred(key, stored);
            }
            else
            {
                Preferences.Default.Set(key, stored);
            }
        }

        // under the gate
        private void load()
        {
            if (list == null || set == null)
            {
                list = parse(localOnly ? SLocalOnlyStore.getMigrating(key) : Preferences.Default.Get(key, ""));
                set = new HashSet<string>(list, StringComparer.Ordinal);
            }
        }
    }
}
