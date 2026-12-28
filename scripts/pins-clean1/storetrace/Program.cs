// The same calls against the stores of the tree that this build compiled; the output is the table "case -> what happens".
using IXICore.Meta;
using Microsoft.Maui.Storage;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;

static class T
{
    static int n = 0;
    static readonly Assembly asm = typeof(SAppDeclines).Assembly;
    static readonly Type pure = asm.GetType("SPIXI.Meta.SPeerRows") ?? typeof(SAppDeclines);   // where the four pure members live
    static string dir = "";

    static string show(object? o) => o == null ? "null" : o is string s ? "\"" + s + "\"" : o is bool b ? (b ? "true" : "false") : o is List<string> l ? "[" + string.Join(" ; ", l) + "]" : o.ToString() ?? "";
    static object? P(string name, params object?[] args)
    {
        try { return pure.GetMethod(name, BindingFlags.Public | BindingFlags.Static)!.Invoke(null, args); }
        catch (TargetInvocationException e) { return "THROWS " + e.InnerException!.GetType().Name; }
    }
    static string file() { try { SLocalOnlyStore.flush(); string p = SLocalOnlyStore.path(); return File.Exists(p) ? File.ReadAllText(p) : "(no file)"; } catch (Exception e) { return "(not readable: " + e.GetType().Name + ")"; } }
    static string cut(string s) => s.Length <= 300 ? s : s.Substring(0, 120) + " ...(" + s.Length + " chars, sha " + Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(s))).Substring(0, 16) + ")... " + s.Substring(s.Length - 60);
    static void row(string what, object? result)
    {
        string prefs = string.Join(" | ", Preferences.Default.d.OrderBy(k => k.Key, StringComparer.Ordinal).Select(k => k.Key + "=" + cut(k.Value)));
        string calls = string.Join(" ; ", Preferences.Default.calls.Select(cut)); Preferences.Default.calls.Clear();
        string logs; lock (Logging.lines) { logs = string.Join(" ; ", Logging.lines); Logging.lines.Clear(); }
        Console.WriteLine($"{++n:000} {what} -> {show(result)} || prefs calls: {(calls == "" ? "-" : calls)} || prefs: {(prefs == "" ? "-" : prefs)} || local file: {cut(file())} || log: {(logs == "" ? "-" : logs)}");
    }
    static void restart(string store)   // the next read parses the stored value again; the local-only store forgets its own cache too
    {
        Type t = asm.GetType("SPIXI.Meta." + store)!;
        FieldInfo? rows = t.GetField("rows", BindingFlags.NonPublic | BindingFlags.Static);
        if (rows != null) rows.FieldType.GetMethod("resetCacheForTest")!.Invoke(rows.GetValue(null), null);
        else foreach (string f in new[] { "cache", "cacheSet" }) t.GetField(f, BindingFlags.NonPublic | BindingFlags.Static)?.SetValue(null, null);
        try { SLocalOnlyStore.flush(); } catch (Exception) { } SLocalOnlyStore.resetForTests();
    }
    static void fresh()
    {
        foreach (string s in new[] { "SAppDeclines", "SAppJoins", "SVoicePlayed" }) restart(s);
        SLocalOnlyStore.clearAll(); SLocalOnlyStore.resetForTests(); Preferences.Default.d.Clear(); Preferences.Default.calls.Clear();
        Preferences.Default.failGet = Preferences.Default.failSet = Preferences.Default.failRemove = false; lock (Logging.lines) Logging.lines.Clear();
    }

    record Store(string name, string key, int cap, bool local, Func<string?, string?, bool> has, Func<string?, string?, bool> add, Action<string?> clear, Action clearAll);

    static void Main()
    {
        dir = Path.Combine(Path.GetTempPath(), "storetrace-" + Guid.NewGuid().ToString("N")); Directory.CreateDirectory(dir);
        SLocalOnlyStore.folder = () => dir;
        Store[] stores = {
            new("SAppDeclines", "app_declines", SAppDeclines.CAP, false, SAppDeclines.has, SAppDeclines.add, SAppDeclines.clear, SAppDeclines.clearAll),
            new("SAppJoins", "app_joins", SAppJoins.CAP, true, SAppJoins.has, SAppJoins.add, SAppJoins.clear, SAppJoins.clearAll),
            new("SVoicePlayed", "voice_played", SVoicePlayed.CAP, true, SVoicePlayed.has, SVoicePlayed.add, SVoicePlayed.clear, SVoicePlayed.clearAll),
        };
        Console.WriteLine("## the pure members");
        row("entry(P, AbC0)", P("entry", "P", "AbC0")); row("entry(\"\", \"\")", P("entry", "", "")); row("entry(P, null)", P("entry", "P", null));
        foreach (string? raw in new string?[] { null, "", "A|aa", "A|aa,B|bb", " A|aa , B|bb ", "A|aa,A|aa,B|bb,A|aa", "x,|aa,A|,A|b|c,,A|ok", "A|AA,a|aa", ",,,", "A|aa,", "A |aa", "A|a a", "|", "A||b" })
            row("parse(" + show(raw) + ")", P("parse", raw));
        var five = new List<string> { "A|1", "B|2", "C|3", "D|4", "E|5" };
        foreach (int cap in new[] { 0, 1, 3, 5, 9 }) row("serialize([A|1..E|5], " + cap + ")", P("serialize", five, cap));
        row("serialize([], 4)", P("serialize", new List<string>(), 4));
        foreach (string peer in new[] { "A", "AB", "", "Z" }) { var l = new List<string> { "A|1", "AB|2", "A|3", "B|A|" }; object? r = P("clearInto", l, peer); row("clearInto([A|1 ; AB|2 ; A|3 ; B|A|], " + show(peer) + ") leaves " + show(l), r); }

        foreach (Store s in stores)
        {
            Console.WriteLine("## " + s.name + " (key " + s.key + ", cap " + s.cap + ", " + (s.local ? "local-only file" : "preferences") + ")");
            fresh();
            row("empty: has(null, aa)", s.has(null, "aa")); row("empty: has(\"\", aa)", s.has("", "aa")); row("empty: has(P, null)", s.has("P", null)); row("empty: has(P, \"\")", s.has("P", "")); row("empty: has(P, aa)", s.has("P", "aa"));
            row("add(null, aa)", s.add(null, "aa")); row("add(\"\", aa)", s.add("", "aa")); row("add(P, null)", s.add("P", null)); row("add(P, \"\")", s.add("P", ""));
            row("add(P, ABCD)", s.add("P", "ABCD")); row("add(P, abcd) again, other case", s.add("P", "abcd")); row("has(P, AbCd)", s.has("P", "AbCd")); row("has(p, abcd) other peer case", s.has("p", "abcd"));
            row("add(Q, 01)", s.add("Q", "01")); row("add(PQ, 02)", s.add("PQ", "02")); row("add(P, 03)", s.add("P", "03"));
            row("clear(null)", Do(() => s.clear(null))); row("clear(\"\")", Do(() => s.clear(""))); row("clear(Z) no entry", Do(() => s.clear("Z")));
            row("clear(P)", Do(() => s.clear("P"))); row("has(P, abcd) after clear", s.has("P", "abcd")); row("has(PQ, 02) after clear(P)", s.has("PQ", "02")); row("has(Q, 01)", s.has("Q", "01"));
            restart(s.name); row("after a restart: has(Q, 01)", s.has("Q", "01")); row("after a restart: has(P, 03)", s.has("P", "03"));
            row("clearAll()", Do(s.clearAll)); row("has(Q, 01) after clearAll", s.has("Q", "01")); row("add(Q, 01) after clearAll", s.add("Q", "01"));
            restart(s.name); row("after a restart: has(Q, 01)", s.has("Q", "01"));

            // values that an older version stored
            foreach (string old in new[] { "A|aa,B|bb", " A|aa , B|bb ,junk,|x,C|", "A|AA,B|bb", "A|aa,A|aa,B|bb" })
            {
                fresh(); Preferences.Default.d[s.key] = old;
                row("OLD VALUE in preferences " + show(old) + ": has(A, aa)", s.has("A", "aa")); row("  has(A, AA)", s.has("A", "AA")); row("  has(B, bb)", s.has("B", "bb"));
                row("  add(C, cc)", s.add("C", "cc")); row("  clear(A)", Do(() => s.clear("A")));
                restart(s.name); row("  after a restart: has(B, bb)", s.has("B", "bb")); row("  has(C, cc)", s.has("C", "cc"));
            }
            // a value in the local-only file of an older version (and beside it a value in the preferences)
            fresh(); SLocalOnlyStore.set(s.key, "L|01,M|02"); SLocalOnlyStore.resetForTests(); Preferences.Default.d[s.key] = "X|99";
            row("OLD FILE {" + s.key + ": L|01,M|02} and preferences X|99: has(L, 01)", s.has("L", "01")); row("  has(X, 99)", s.has("X", "99")); row("  add(N, 03)", s.add("N", "03")); row("  clear(L)", Do(() => s.clear("L")));
            restart(s.name); row("  after a restart: has(M, 02)", s.has("M", "02")); row("  has(L, 01)", s.has("L", "01")); row("  clearAll()", Do(s.clearAll));

            // more than the cap
            fresh(); int extra = 3;
            for (int i = 0; i < s.cap + extra; i++) if (!s.add("P", i.ToString("x6"))) { row("cap: add " + i + " answered false", false); break; }
            Preferences.Default.calls.Clear();
            row("cap: after " + (s.cap + extra) + " adds: has(P, 000000) the oldest", s.has("P", "000000")); row("cap: has(P, 000002)", s.has("P", "000002")); row("cap: has(P, 000003)", s.has("P", "000003")); row("cap: has the newest", s.has("P", (s.cap + extra - 1).ToString("x6")));
            row("cap: add the newest again", s.add("P", (s.cap + extra - 1).ToString("x6")));
            // a stored value longer than the cap (an older version with a larger cap)
            fresh(); Preferences.Default.d[s.key] = string.Join(",", Enumerable.Range(0, s.cap + 5).Select(i => "O|" + i.ToString("x6")));
            row("LONGER THAN THE CAP in preferences: has(O, 000000)", s.has("O", "000000")); row("  add(O, ffffff)", s.add("O", "ffffff")); row("  has(O, 000000)", s.has("O", "000000")); row("  has(O, 000005)", s.has("O", "000005")); row("  has(O, 000006)", s.has("O", "000006"));
            row("  clear(O)", Do(() => s.clear("O")));

            // the store fails
            fresh(); Preferences.Default.failGet = true;
            row("FAIL preferences.Get: has(P, aa)", s.has("P", "aa")); row("  add(P, aa)", s.add("P", "aa")); row("  clear(P)", Do(() => s.clear("P")));
            Preferences.Default.failGet = false; row("  Get works again: has(P, aa)", s.has("P", "aa")); row("  add(P, bb)", s.add("P", "bb"));
            fresh(); Preferences.Default.failSet = true;
            row("FAIL preferences.Set: add(P, aa)", s.add("P", "aa")); row("  has(P, aa)", s.has("P", "aa")); row("  add(P, aa) again", s.add("P", "aa")); row("  add(P, bb)", s.add("P", "bb")); row("  clear(P)", Do(() => s.clear("P"))); row("  has(P, bb)", s.has("P", "bb"));
            Preferences.Default.failSet = false; restart(s.name); row("  Set works again, after a restart: has(P, aa)", s.has("P", "aa"));
            fresh(); s.add("P", "aa"); Preferences.Default.calls.Clear(); Preferences.Default.failRemove = true;
            row("FAIL preferences.Remove: clearAll()", Do(s.clearAll)); row("  has(P, aa)", s.has("P", "aa")); Preferences.Default.failRemove = false; restart(s.name); row("  after a restart: has(P, aa)", s.has("P", "aa"));
            fresh(); Preferences.Default.d[s.key] = "A|aa"; Preferences.Default.failRemove = true;
            row("FAIL preferences.Remove with an old value: has(A, aa)", s.has("A", "aa")); row("  add(B, bb)", s.add("B", "bb")); Preferences.Default.failRemove = false; restart(s.name); row("  after a restart: has(A, aa)", s.has("A", "aa")); row("  has(B, bb)", s.has("B", "bb"));
            // the folder of the local-only file fails
            fresh(); SLocalOnlyStore.folder = () => throw new IOException("folder");
            row("FAIL the local-only folder: has(P, aa)", s.has("P", "aa")); row("  add(P, aa)", s.add("P", "aa")); row("  clear(P)", Do(() => s.clear("P"))); row("  clearAll()", Do(s.clearAll));
            SLocalOnlyStore.folder = () => dir; lock (Logging.lines) Logging.lines.Clear();
        }
        Console.WriteLine("## the three sets do not share entries");
        fresh(); SAppDeclines.add("P", "aa"); SAppJoins.add("P", "bb"); SVoicePlayed.add("P", "cc");
        row("declines has aa / bb / cc", "" + SAppDeclines.has("P", "aa") + SAppDeclines.has("P", "bb") + SAppDeclines.has("P", "cc")); row("joins has aa / bb / cc", "" + SAppJoins.has("P", "aa") + SAppJoins.has("P", "bb") + SAppJoins.has("P", "cc")); row("voice has aa / bb / cc", "" + SVoicePlayed.has("P", "aa") + SVoicePlayed.has("P", "bb") + SVoicePlayed.has("P", "cc"));
        SAppJoins.resetCacheForTest(); SVoicePlayed.resetCacheForTest(); row("after resetCacheForTest of joins and voice: joins bb, voice cc", "" + SAppJoins.has("P", "bb") + SVoicePlayed.has("P", "cc"));
        try { Directory.Delete(dir, true); } catch (Exception) { }
    }
    static string Do(Action a) { try { a(); return "returns"; } catch (Exception e) { return "THROWS " + e.GetType().Name; } }
}
