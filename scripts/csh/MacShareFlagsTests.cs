// EXECUTED: the REAL MacShareFlags block of Spixi/Utils/SpixiFlags.cs over the stubbed Preferences / Logging.
// Shown: the key; absent = ON; a stored 0 acts only in dev mode; another switch's stored 0 changes nothing; the [FLAGS] line; the
// switch is read lazily, once per process, with ONE line at the first read; a store that throws keeps it ON.
// NOT shown: the call sites (Mac code, not compiled here): scripts/pins-macshare/a-share.mjs.
// Deliberate breaks: scripts/pins-macshare/breaks.mjs (kind csh).
using System;
using System.Collections.Generic;
using System.Reflection;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MacShareFlagsTests
{
    private static Preferences P => Preferences.Default;
    private static List<string> Lines => IXICore.Meta.Logging.lines;

    private static void freshProcess()
    {
        typeof(MacShareFlags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        Lines.Clear();
    }

    /** One body over its own preference dictionary; the dictionary found is put back. */
    private static void store(Action body)
    {
        var before = new Dictionary<string, string>(P.d);
        try
        {
            P.d.Clear();
            freshProcess();
            body();
        }
        finally
        {
            P.d.Clear();
            foreach (var kv in before) P.d[kv.Key] = kv.Value;
            freshProcess();
        }
    }

    private static int readWith(bool? dev, int? stored)
    {
        P.d.Clear();
        if (dev != null) P.Set("devMode", dev.Value);
        if (stored != null) P.Set(MacShareFlags.NoItemsHandlerKey, stored.Value);
        Lines.Clear();
        int b = MacShareFlags.read();
        Assert.AreEqual(0, Lines.Count, "read() logs nothing");
        return b;
    }

    [TestMethod]
    public void msh_key_and_line()
    {
        Assert.AreEqual("flagMacShareNoItems", MacShareFlags.NoItemsHandlerKey);
        Assert.AreEqual("[FLAGS] macshare noitems=1", MacShareFlags.flagsLine(1));
        Assert.AreEqual("[FLAGS] macshare noitems=0", MacShareFlags.flagsLine(0));
    }

    [TestMethod]
    public void msh_absent_is_on()
    {
        store(() =>
        {
            foreach (bool? dev in new bool?[] { null, false, true }) Assert.AreEqual(1, readWith(dev, null), "no key (dev " + dev + ")");
            foreach (int v in new[] { 1, 2, -1, int.MaxValue, int.MinValue }) Assert.AreEqual(1, readWith(true, v), "stored " + v + ": only a 0 turns it off");
        });
    }

    [TestMethod]
    public void msh_stored_zero_acts_only_in_dev_mode()
    {
        store(() =>
        {
            Assert.AreEqual(0, readWith(true, 0), "dev on + 0");
            Assert.AreEqual(1, readWith(false, 0), "dev off + 0");
            Assert.AreEqual(1, readWith(null, 0), "dev absent + 0");
            P.d.Clear();
            P.Set("devMode", true);
            foreach (string other in new[] { "flagMacNativeScan", MacfixaFlags.MacSaveToFolderKey }) P.Set(other, 0);
            Assert.AreEqual(1, MacShareFlags.read(), "another switch's stored 0 changes nothing");
        });
    }

    [TestMethod]
    public void msh_read_lazily_one_line_per_process()
    {
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(MacShareFlags.NoItemsHandlerKey, 0);
            Assert.AreEqual(0, Lines.Count, "nothing read or logged before the first use");
            Assert.IsFalse(MacShareFlags.NoItemsHandler);
            P.Set(MacShareFlags.NoItemsHandlerKey, 1);
            Assert.IsFalse(MacShareFlags.NoItemsHandler, "a store change after the first read acts at the next start");
            Assert.AreEqual("[FLAGS] macshare noitems=0", string.Join("|", Lines), "ONE line, at the first read");
        });
    }

    [TestMethod]
    public void msh_a_throwing_store_keeps_it_on()
    {
        Preferences was = Preferences.Default;
        try
        {
            Preferences.Default = new Preferences { d = null! };
            freshProcess();
            Assert.AreEqual(1, MacShareFlags.read());
            Assert.AreEqual(0, Lines.Count, "read() logs nothing on a throw");
        }
        finally
        {
            Preferences.Default = was;
            freshProcess();
        }
    }
}
