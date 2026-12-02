// EXECUTED: the REAL WebViewStoreRules + StoreVarGuard of Spixi/Utils/WebViewStoreRules.cs (a fake environment for the
// guard) and the REAL WinStoreFlags of Spixi/Utils/SpixiFlags.cs over the stubbed Preferences / Logging.
// Linux paths; the rules are separator-agnostic (Path.*). NOT shown here: Platforms/Windows/WebViewStoreFolder.cs (the
// file I/O, the process variable, the log line) and the call sites — Windows-only; the source pins read those.
// DELIBERATE BREAKS (one mutation each in a copy of WebViewStoreRules.cs, then node scripts/run-csh.mjs; the red test):
//   b1 isId `[0-9a-f]` → `[0-9a-fA-F]` [is_id_exactly_32_lower_hex, read_id_trims_and_refuses_junk, folder_only_for_an_id]
//   b2 isInside: `if (full(path!) == full(parent!)) return true;` first in the try [is_inside_strict_child_only, wipe_targets_refuses_a_new_folder_outside_root]
//   b3 wipeTargets: the newFolder's ` && !same(newFolder, inUse, ignoreCase)` removed [wipe_targets_never_the_one_in_use]
//   b4 StoreVarGuard.launch: `try { start(); } finally { set(o); }` → `start(); set(o);` [guard_launch_restores_after_a_throw]
//   b5 StoreVarGuard.reassert: `Owned != null && ` removed [guard_reassert_not_owned_keeps_a_user_value]
//   b6 isId `\\z` → `$` [is_id_refuses_a_trailing_newline]
//   b7 StoreVarGuard.own: `Owned = folder;` before `set(folder);` [guard_own_owns_nothing_when_the_set_throws]
using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class WebViewStoreTests
{
    private const string Id = "0123456789abcdef0123456789abcdef";
    private static readonly string Lad = Path.Combine("/", "home", "u", "AppData", "Local");
    private static readonly string Exe = Path.Combine("/", "apps", "Spixi");
    private static string Root => Path.Combine(Lad, "Spixi", "WebView2");
    private static string New => Path.Combine(Root, Id);
    private static string Old => Path.Combine(Exe, "Spixi.exe.WebView2");

    /** A fake process environment: the one variable, and every value it took. */
    private sealed class FakeEnv
    {
        public string? value;
        public readonly List<string?> writes = new List<string?>();
        public StoreVarGuard guard() => new StoreVarGuard(() => value, v => { value = v; writes.Add(v); });
    }

    [TestMethod]
    public void constants()
    {
        Assert.AreEqual("WEBVIEW2_USER_DATA_FOLDER", WebViewStoreRules.Variable);
        Assert.AreEqual("webview-store.id", WebViewStoreRules.IdFileName);
        Assert.AreEqual("Spixi.exe.WebView2", WebViewStoreRules.OldStoreName);
        Assert.AreEqual(64, WebViewStoreRules.IdMaxBytes);
        Assert.AreEqual("[WVSTORE] folder=new", WebViewStoreRules.lineNew);
        Assert.AreEqual("[WVSTORE] folder=old", WebViewStoreRules.lineOld);
        Assert.AreEqual("[WVSTORE] folder=failed (IOException)", WebViewStoreRules.failedLine(new IOException("C:\\secret\\path")), "the type only, never the message");
    }

    [TestMethod]
    public void is_id_exactly_32_lower_hex()
    {
        Assert.IsTrue(WebViewStoreRules.isId(Id));
        Assert.IsTrue(WebViewStoreRules.isId(new string('f', 32)));
        Assert.IsFalse(WebViewStoreRules.isId(Id.ToUpperInvariant()), "upper case");
        Assert.IsFalse(WebViewStoreRules.isId("0123456789ABCDEF0123456789abcdef"), "mixed case");
        Assert.IsFalse(WebViewStoreRules.isId(Id.Substring(1)), "31 characters");
        Assert.IsFalse(WebViewStoreRules.isId(Id + "0"), "33 characters");
        Assert.IsFalse(WebViewStoreRules.isId(null), "null");
        Assert.IsFalse(WebViewStoreRules.isId(""), "empty");
        Assert.IsFalse(WebViewStoreRules.isId("..\\x"), "path text");
        Assert.IsFalse(WebViewStoreRules.isId("a/b"), "path text");
        Assert.IsFalse(WebViewStoreRules.isId("..\\" + Id.Substring(3)), "path text, 32 characters");
        Assert.IsFalse(WebViewStoreRules.isId("0123456789abcdef0123456789abcdeg"), "g is not hex");
        Assert.IsFalse(WebViewStoreRules.isId(" " + Id.Substring(1)), "white space inside");
    }

    [TestMethod]
    public void read_id_trims_and_refuses_junk()
    {
        Assert.AreEqual(Id, WebViewStoreRules.readId(Id));
        Assert.AreEqual(Id, WebViewStoreRules.readId("  " + Id + "\r\n"), "white space around is removed");
        Assert.AreEqual(null, WebViewStoreRules.readId(null));
        Assert.AreEqual(null, WebViewStoreRules.readId(""));
        Assert.AreEqual(null, WebViewStoreRules.readId("junk"));
        Assert.AreEqual(null, WebViewStoreRules.readId(Id + " x"), "a second word");
        Assert.AreEqual(null, WebViewStoreRules.readId(Id.ToUpperInvariant()), "upper case is not an id");
        Assert.AreEqual(null, WebViewStoreRules.readId("../../" + Id), "path text");
    }

    [TestMethod]
    public void new_id_takes_16_bytes()
    {
        var bytes = new byte[16];
        for (int i = 0; i < 16; i++) bytes[i] = (byte)(i * 17);
        string id = WebViewStoreRules.newId(bytes);
        Assert.AreEqual("00112233445566778899aabbccddeeff", id);
        Assert.IsTrue(WebViewStoreRules.isId(id), "a new id is an id");
        foreach (int n in new[] { 0, 15, 17, 32 })
        {
            bool threw = false;
            try { WebViewStoreRules.newId(new byte[n]); } catch (ArgumentException) { threw = true; }
            Assert.IsTrue(threw, n + " bytes throw");
        }
        bool nullThrew = false;
        try { WebViewStoreRules.newId(null!); } catch (ArgumentException) { nullThrew = true; }
        Assert.IsTrue(nullThrew, "null throws");
    }

    [TestMethod]
    public void root_and_old_store_need_a_rooted_folder()
    {
        Assert.AreEqual(Path.Combine(Lad, "Spixi", "WebView2"), WebViewStoreRules.root(Lad));
        Assert.AreEqual(null, WebViewStoreRules.root(null));
        Assert.AreEqual(null, WebViewStoreRules.root(""));
        Assert.AreEqual(null, WebViewStoreRules.root("AppData/Local"), "not rooted");
        Assert.AreEqual(Path.Combine(Exe, "Spixi.exe.WebView2"), WebViewStoreRules.oldStore(Exe));
        Assert.AreEqual(null, WebViewStoreRules.oldStore(null));
        Assert.AreEqual(null, WebViewStoreRules.oldStore(""));
        Assert.AreEqual(null, WebViewStoreRules.oldStore("apps/Spixi"), "not rooted");
    }

    [TestMethod]
    public void folder_only_for_an_id()
    {
        Assert.AreEqual(New, WebViewStoreRules.folder(Lad, Id));
        Assert.AreEqual(null, WebViewStoreRules.folder(Lad, null));
        Assert.AreEqual(null, WebViewStoreRules.folder(Lad, "junk"), "a file's junk never reaches a path");
        Assert.AreEqual(null, WebViewStoreRules.folder(Lad, "../../evil"));
        Assert.AreEqual(null, WebViewStoreRules.folder(Lad, "  " + Id), "folder takes no untrimmed text");
        Assert.AreEqual(null, WebViewStoreRules.folder(Lad, Id.ToUpperInvariant()));
        Assert.AreEqual(null, WebViewStoreRules.folder("AppData/Local", Id), "local app data not rooted");
        Assert.AreEqual(null, WebViewStoreRules.folder(null, Id));
    }

    [TestMethod]
    public void is_inside_strict_child_only()
    {
        Assert.IsTrue(WebViewStoreRules.isInside(New, Root, false), "a strict child");
        Assert.IsTrue(WebViewStoreRules.isInside(New + "/", Root + "/", false), "trailing separators removed");
        Assert.IsFalse(WebViewStoreRules.isInside(Root, Root, false), "equal");
        Assert.IsFalse(WebViewStoreRules.isInside(Root + "/", Root, false), "equal with a trailing separator");
        Assert.IsFalse(WebViewStoreRules.isInside(Path.Combine(Root, ".."), Root, false), "the parent itself");
        Assert.IsFalse(WebViewStoreRules.isInside(Root + "/../../evil", Root, false), "a `..` that leaves");
        Assert.IsTrue(WebViewStoreRules.isInside(Root + "/x/../" + Id, Root, false), "a `..` that stays inside");
        Assert.IsFalse(WebViewStoreRules.isInside(Root + "x", Root, false), "a sibling with the same prefix (WebView2x)");
        Assert.IsFalse(WebViewStoreRules.isInside(Path.Combine(Root + "x", Id), Root, false), "below a sibling with the same prefix");
        Assert.IsFalse(WebViewStoreRules.isInside(New.ToUpperInvariant(), Root, false), "case counts without ignoreCase");
        Assert.IsTrue(WebViewStoreRules.isInside(New.ToUpperInvariant(), Root, true), "ignoreCase");
        Assert.IsFalse(WebViewStoreRules.isInside(Root.ToUpperInvariant(), Root, true), "equal under ignoreCase");
        Assert.IsFalse(WebViewStoreRules.isInside(null, Root, false));
        Assert.IsFalse(WebViewStoreRules.isInside(New, null, false));
        Assert.IsFalse(WebViewStoreRules.isInside("Spixi/WebView2/" + Id, "Spixi/WebView2", false), "not rooted");
        Assert.IsFalse(WebViewStoreRules.isInside("/a\0b/c", "/a\0b", false), "a throw → false");
    }

    [TestMethod]
    public void wipe_targets_nothing_without_in_use()
    {
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(null, New, Old, Lad, Exe, true).Count, "in use unknown: delete nothing");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets("", New, Old, Lad, Exe, true).Count);
    }

    [TestMethod]
    public void wipe_targets_never_the_one_in_use()
    {
        var a = WebViewStoreRules.wipeTargets(New, New, Old, Lad, Exe, true);
        Assert.AreEqual(1, a.Count, "the new store in use: only the old one");
        Assert.AreEqual(Old, a[0]);
        var b = WebViewStoreRules.wipeTargets(Old, New, Old, Lad, Exe, true);
        Assert.AreEqual(1, b.Count, "the old store in use: only the new one");
        Assert.AreEqual(New, b[0]);
        Assert.AreEqual(1, WebViewStoreRules.wipeTargets(New.ToUpperInvariant(), New, Old, Lad, Exe, true).Count, "in use under ignoreCase is still in use");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New + "/", New, null, Lad, Exe, true).Count, "in use with a trailing separator");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Root + "/x/../" + Id, New, null, Lad, Exe, false).Count, "in use spelled another way");
    }

    [TestMethod]
    public void wipe_targets_deletes_the_other_store()
    {
        var a = WebViewStoreRules.wipeTargets(Path.Combine(Root, new string('e', 32)), New, Old, Lad, Exe, false);
        Assert.AreEqual(2, a.Count, "another folder in use: both candidates");
        Assert.IsTrue(a.Contains(New) && a.Contains(Old));
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New, null, null, Lad, Exe, true).Count, "no candidates: nothing");
    }

    [TestMethod]
    public void wipe_targets_refuses_a_new_folder_outside_root()
    {
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Old, Root + "/../../evil", null, Lad, Exe, true).Count, "a `..` escape");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Old, Root, null, Lad, Exe, true).Count, "the root itself");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Old, Path.Combine(Root + "x", Id), null, Lad, Exe, true).Count, "a sibling with the same prefix");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Old, Path.Combine("/", "elsewhere", Id), null, Lad, Exe, true).Count, "another folder");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Old, New, null, null, Exe, true).Count, "no local app data: no root");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(Old, "Spixi/WebView2/" + Id, null, Lad, Exe, true).Count, "not rooted");
    }

    [TestMethod]
    public void wipe_targets_refuses_an_old_folder_that_is_not_the_old_store()
    {
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New, null, Exe, Lad, Exe, true).Count, "the exe folder itself");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New, null, Path.Combine(Exe, "Other.WebView2"), Lad, Exe, true).Count, "another name");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New, null, Path.Combine("/", "other", "Spixi.exe.WebView2"), Lad, Exe, true).Count, "another folder");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New, null, Old, Lad, null, true).Count, "no base directory");
        Assert.AreEqual(0, WebViewStoreRules.wipeTargets(New, null, Old, Lad, "apps/Spixi", true).Count, "base directory not rooted");
        Assert.AreEqual(1, WebViewStoreRules.wipeTargets(New, null, Old + "/", Lad, Exe + "/", true).Count, "trailing separators are the same folder");
    }

    [TestMethod]
    public void guard_own_sets()
    {
        var env = new FakeEnv();
        var g = env.guard();
        Assert.AreEqual(null, g.Owned);
        g.own(New);
        Assert.AreEqual(New, env.value);
        Assert.AreEqual(New, g.Owned);
    }

    [TestMethod]
    public void guard_launch_removes_during_start_and_restores()
    {
        var env = new FakeEnv();
        var g = env.guard();
        g.own(New);
        string? seen = "unset";
        g.launch(() => seen = env.value);
        Assert.AreEqual(null, seen, "removed while the program starts");
        Assert.AreEqual(New, env.value, "put back after");
    }

    [TestMethod]
    public void guard_launch_restores_after_a_throw()
    {
        var env = new FakeEnv();
        var g = env.guard();
        g.own(New);
        bool threw = false;
        try { g.launch(() => throw new InvalidOperationException()); } catch (InvalidOperationException) { threw = true; }
        Assert.IsTrue(threw, "the exception of start propagates");
        Assert.AreEqual(New, env.value, "put back after a throw");
    }

    [TestMethod]
    public void guard_launch_not_owned_touches_nothing()
    {
        var env = new FakeEnv();
        var g = env.guard();
        int ran = 0;
        g.launch(() => ran++);
        Assert.AreEqual(1, ran);
        Assert.AreEqual(0, env.writes.Count, "Owned null: nothing touched");
        env.value = Path.Combine("/", "users", "own");
        g.launch(() => ran++);
        Assert.AreEqual(2, ran);
        Assert.AreEqual(0, env.writes.Count, "a user's own value, Owned null: nothing touched");
        Assert.AreEqual(Path.Combine("/", "users", "own"), env.value);
    }

    [TestMethod]
    public void guard_launch_another_value_touches_nothing()
    {
        var env = new FakeEnv();
        var g = env.guard();
        g.own(New);
        env.value = Path.Combine("/", "users", "own");
        int writes = env.writes.Count;
        string? seen = null;
        g.launch(() => seen = env.value);
        Assert.AreEqual(Path.Combine("/", "users", "own"), seen, "the variable is not ours: start alone");
        Assert.AreEqual(writes, env.writes.Count, "nothing touched");
        env.value = New.ToUpperInvariant();
        g.launch(() => seen = env.value);
        Assert.AreEqual(New.ToUpperInvariant(), seen, "ordinal: another case is another value");
    }

    [TestMethod]
    public void guard_nested_launch_leaves_it_removed()
    {
        var env = new FakeEnv();
        var g = env.guard();
        g.own(New);
        string? inner = "unset", afterInner = "unset";
        g.launch(() =>
        {
            g.launch(() => inner = env.value);
            afterInner = env.value;
        });
        Assert.AreEqual(null, inner, "the nested start sees it removed");
        Assert.AreEqual(null, afterInner, "the nested launch does not put it back");
        Assert.AreEqual(New, env.value, "the outer launch puts it back");
    }

    [TestMethod]
    public void guard_reassert_wins_during_a_launch()
    {
        var env = new FakeEnv();
        var g = env.guard();
        g.reassert();
        Assert.AreEqual(0, env.writes.Count, "Owned null: reassert sets nothing");
        g.own(New);
        string? during = "unset";
        g.launch(() => { g.reassert(); during = env.value; });
        Assert.AreEqual(New, during, "a new WebView during a launch: the store wins");
        Assert.AreEqual(New, env.value);
        env.value = Path.Combine("/", "users", "own");
        g.reassert();
        Assert.AreEqual(New, env.value, "reassert puts ours back over any other value");
        int writes = env.writes.Count;
        g.reassert();
        Assert.AreEqual(writes, env.writes.Count, "already ours: no write");
    }

    [TestMethod]
    public void guard_reassert_not_owned_keeps_a_user_value()
    {
        var env = new FakeEnv { value = Path.Combine("/", "users", "own") };
        var g = env.guard();
        g.reassert();
        Assert.AreEqual(0, env.writes.Count, "Owned null (switch OFF or a failed set-up): a user's own value is not touched");
        Assert.AreEqual(Path.Combine("/", "users", "own"), env.value);
    }

    [TestMethod]
    public void is_id_refuses_a_trailing_newline()
    {
        Assert.IsFalse(WebViewStoreRules.isId(Id + "\n"), "a newline after the id is not an id (\\z, not $)");
        Assert.AreEqual(null, WebViewStoreRules.folder(Lad, Id + "\n"), "and it never reaches a path");
    }

    [TestMethod]
    public void guard_own_owns_nothing_when_the_set_throws()
    {
        var g = new StoreVarGuard(() => null, v => throw new InvalidOperationException("no environment"));
        bool threw = false;
        try { g.own(New); } catch (InvalidOperationException) { threw = true; }
        Assert.IsTrue(threw, "the set's exception goes on to the caller (the set-up's catch)");
        Assert.AreEqual(null, g.Owned, "a set that throws leaves nothing owned: no launch or reassert acts on it");
    }

    private static Preferences P => Preferences.Default;

    private static void freshProcess()
    {
        typeof(WinStoreFlags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        IXICore.Meta.Logging.lines.Clear();
    }

    private static int readWith(Action set)
    {
        var before = new Dictionary<string, string>(P.d);
        try
        {
            P.d.Clear();
            set();
            IXICore.Meta.Logging.lines.Clear();
            int b = WinStoreFlags.read();
            Assert.AreEqual(0, IXICore.Meta.Logging.lines.Count, "read() logs nothing");
            return b;
        }
        finally
        {
            P.d.Clear();
            foreach (var kv in before) P.d[kv.Key] = kv.Value;
        }
    }

    [TestMethod]
    public void win_store_flag_read_rules()
    {
        Assert.AreEqual("flagWinStoreFolder", WinStoreFlags.WinStoreFolderKey);
        Assert.AreEqual(1, readWith(() => { }), "absent: ON");
        Assert.AreEqual(1, readWith(() => P.Set("devMode", true)), "dev mode alone: ON");
        Assert.AreEqual(0, readWith(() => { P.Set("devMode", true); P.Set(WinStoreFlags.WinStoreFolderKey, 0); }), "dev mode + 0: OFF");
        Assert.AreEqual(1, readWith(() => P.Set(WinStoreFlags.WinStoreFolderKey, 0)), "0 without dev mode: ON");
        Assert.AreEqual(1, readWith(() => { P.Set("devMode", false); P.Set(WinStoreFlags.WinStoreFolderKey, 0); }), "0 with dev mode off: ON");
    }

    [TestMethod]
    public void win_store_flag_throwing_store_is_on()
    {
        Preferences was = Preferences.Default;
        try
        {
            Preferences.Default = new Preferences { d = null! };
            freshProcess();
            Assert.AreEqual(1, WinStoreFlags.read(), "a throwing store: ON");
            Assert.AreEqual(0, IXICore.Meta.Logging.lines.Count, "read() logs nothing on a throw");
        }
        finally
        {
            Preferences.Default = was;
            freshProcess();
        }
    }

    [TestMethod]
    public void win_store_flag_line_and_lazy_read()
    {
        Assert.AreEqual("[FLAGS] winstore folder=0", WinStoreFlags.flagsLine(0));
        Assert.AreEqual("[FLAGS] winstore folder=1", WinStoreFlags.flagsLine(1));
        var before = new Dictionary<string, string>(P.d);
        try
        {
            P.d.Clear();
            freshProcess();
            P.Set("devMode", true);
            P.Set(WinStoreFlags.WinStoreFolderKey, 0);
            Assert.AreEqual(0, IXICore.Meta.Logging.lines.Count, "nothing read or logged before the first use");
            Assert.IsFalse(WinStoreFlags.WinStoreFolder);
            P.Set(WinStoreFlags.WinStoreFolderKey, 1);
            Assert.IsFalse(WinStoreFlags.WinStoreFolder, "read once per process");
            Assert.AreEqual(1, IXICore.Meta.Logging.lines.Count, "one line");
            Assert.AreEqual("[FLAGS] winstore folder=0", IXICore.Meta.Logging.lines[0]);
        }
        finally
        {
            P.d.Clear();
            foreach (var kv in before) P.d[kv.Key] = kv.Value;
            freshProcess();
        }
    }
}
