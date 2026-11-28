// EXECUTED: the REAL Fixb6Flags of Spixi/Utils/Fixb6Flags.cs over the stubbed Preferences / Logging of Stubs.cs + StubsS16.cs.
// Shown here: each of the two switches is absent = ON, a stored 0 acts only in dev mode, each has its own key and bit, a throwing
// store keeps both ON, read() logs nothing, the [FLAGS] line text, and the switches are read lazily with ONE line per process.
// NOT shown: the call sites (HomePage setCaps, the add-contact push; MAUI-bound, not compiled here) — the pins of pins-fixb6 read those.
// DELIBERATE BREAKS (one mutation each, then node scripts/run-csh.mjs; the red tests in brackets, observed 2026-11-28 over CSH 975):
//   f1 read `Get(QrAmountStrictKey, 1)` → `, 0)` [qr_absent_is_on, own_switches, read_lazily_one_line]
//   f2 read `Get(KnownContactPhotoKey, 1)` → `, 0)` [photo_absent_is_on, own_switches]
//   f3 the catch `return 3;` → `return 1;` [a_throwing_store_is_on]
//   f4 flagsLine `" knownphoto="` → `" photo="` [line_text, read_lazily_one_line]
using System;
using System.Collections.Generic;
using System.Reflection;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class Fixb6FlagsTests
{
    private static Preferences P => Preferences.Default;
    private static List<string> Lines => IXICore.Meta.Logging.lines;

    private static void freshProcess()
    {
        typeof(Fixb6Flags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        Lines.Clear();
    }

    private static void store(Action body)
    {
        var before = new Dictionary<string, string>(P.d);
        try { P.d.Clear(); freshProcess(); body(); }
        finally { P.d.Clear(); foreach (var kv in before) P.d[kv.Key] = kv.Value; freshProcess(); }
    }

    private static int readWith(bool? dev, int? qr, int? photo)
    {
        P.d.Clear();
        if (dev != null) P.Set("devMode", dev.Value);
        if (qr != null) P.Set(Fixb6Flags.QrAmountStrictKey, qr.Value);
        if (photo != null) P.Set(Fixb6Flags.KnownContactPhotoKey, photo.Value);
        Lines.Clear();
        int b = Fixb6Flags.read();
        Assert.AreEqual(0, Lines.Count, "read() logs nothing");
        return b;
    }

    [TestMethod]
    public void keys()
    {
        Assert.AreEqual("flagQrAmountStrict", Fixb6Flags.QrAmountStrictKey);
        Assert.AreEqual("flagKnownContactPhoto", Fixb6Flags.KnownContactPhotoKey);
    }

    [TestMethod]
    public void qr_absent_is_on()
    {
        store(() =>
        {
            foreach (bool? dev in new bool?[] { null, false, true }) Assert.AreEqual(1, readWith(dev, null, 1) & 1, "no QR key (dev " + dev + ") → ON");
            foreach (int v in new[] { 1, 2, -1, int.MaxValue, int.MinValue }) Assert.AreEqual(1, readWith(true, v, 1) & 1, "stored " + v + " in dev mode → ON");
        });
    }

    [TestMethod]
    public void photo_absent_is_on()
    {
        store(() =>
        {
            foreach (bool? dev in new bool?[] { null, false, true }) Assert.AreEqual(2, readWith(dev, 1, null) & 2, "no photo key (dev " + dev + ") → ON");
            foreach (int v in new[] { 1, 2, -1, int.MaxValue, int.MinValue }) Assert.AreEqual(2, readWith(true, 1, v) & 2, "stored " + v + " in dev mode → ON");
        });
    }

    [TestMethod]
    public void stored_zero_acts_only_in_dev_mode()
    {
        store(() =>
        {
            Assert.AreEqual(0, readWith(true, 0, 0), "dev on + both 0 → both OFF");
            Assert.AreEqual(3, readWith(false, 0, 0), "dev off + 0 → ON");
            Assert.AreEqual(3, readWith(null, 0, 0), "dev absent + 0 → ON");
        });
    }

    [TestMethod]
    public void own_switches()
    {
        store(() =>
        {
            Assert.AreEqual(2, readWith(true, 0, null), "the QR 0 turns off bit 1 only");
            Assert.AreEqual(1, readWith(true, null, 0), "the photo 0 turns off bit 2 only");
            P.d.Clear();
            P.Set("devMode", true);
            P.Set(QuoteBox2Flags.SweepOnForgetKey, 0);
            P.Set(SmallFixFlags.DeclineClearsKey, 0);
            P.Set(MacfixaFlags.SwipeTouchLockKey, 0);
            Assert.AreEqual(3, Fixb6Flags.read(), "another switch's stored 0 leaves both ON");
        });
    }

    [TestMethod]
    public void a_throwing_store_is_on()
    {
        Preferences was = Preferences.Default;
        try
        {
            Preferences.Default = new Preferences { d = null! };
            freshProcess();
            Assert.AreEqual(3, Fixb6Flags.read(), "a throwing store: both ON");
            Assert.AreEqual(0, Lines.Count, "read() logs nothing on a throw");
            Assert.IsTrue(Fixb6Flags.QrAmountStrict && Fixb6Flags.KnownContactPhoto, "the properties: ON");
        }
        finally
        {
            Preferences.Default = was;
            freshProcess();
        }
    }

    [TestMethod]
    public void line_text()
    {
        Assert.AreEqual("[FLAGS] fixb6 qramount=0 knownphoto=0", Fixb6Flags.flagsLine(0));
        Assert.AreEqual("[FLAGS] fixb6 qramount=1 knownphoto=0", Fixb6Flags.flagsLine(1));
        Assert.AreEqual("[FLAGS] fixb6 qramount=0 knownphoto=1", Fixb6Flags.flagsLine(2));
        Assert.AreEqual("[FLAGS] fixb6 qramount=1 knownphoto=1", Fixb6Flags.flagsLine(3));
    }

    [TestMethod]
    public void read_lazily_one_line()
    {
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(Fixb6Flags.KnownContactPhotoKey, 0);
            Assert.AreEqual(0, Lines.Count, "nothing read or logged before the first use");
            Assert.IsTrue(Fixb6Flags.QrAmountStrict);
            Assert.IsFalse(Fixb6Flags.KnownContactPhoto);
            P.Set(Fixb6Flags.KnownContactPhotoKey, 1);
            Assert.IsFalse(Fixb6Flags.KnownContactPhoto, "a store change after the first read acts at the next start");
            Assert.AreEqual("[FLAGS] fixb6 qramount=1 knownphoto=0", string.Join("|", Lines), "ONE line, at the first read");
        });
        store(() =>
        {
            Assert.IsTrue(Fixb6Flags.KnownContactPhoto, "absent: ON");
            Assert.AreEqual("[FLAGS] fixb6 qramount=1 knownphoto=1", string.Join("|", Lines));
        });
    }
}
