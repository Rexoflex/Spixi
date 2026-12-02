// memlean — EXECUTED: the REAL MemoryFlags.read / flagsBody of Spixi/Utils/SpixiFlags.cs over the stubbed Preferences.
// Three switches (MemCollect, CacheTrim, InvSkipBlock): absent = ON, a stored 0 acts only in dev mode; the state line passes
// the [P1] grammar (P1Perf.isValidLine: a dev build logs it, a store build compiles P1Perf.line to nothing).
// DELIBERATE BREAKS (#802; each ONE mutation of a full copy, `node scripts/run-csh.mjs`, the red test in brackets; run
// 2026-12-02): f1 `effectiveFlag(dev, c)` → `c != 0` [stored_0_acts_only_in_dev_mode] · f2 `Get(InvSkipBlockKey, 1)` → `, 0)`
//   [absent_is_on, stored_0_acts_only_in_dev_mode] · f3 `cachetrim=" + (b >> 1 & 1)` → `cachetrim=" + (b & 1)` [the_line].
using System;
using System.Collections.Generic;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MemoryFlagsTests
{
    private static Preferences P => Preferences.Default;

    private static int readWith(Action set)
    {
        var before = new Dictionary<string, string>(P.d);
        try
        {
            P.d.Clear();
            set();
            return MemoryFlags.read();
        }
        finally
        {
            P.d.Clear();
            foreach (var kv in before) P.d[kv.Key] = kv.Value;
        }
    }

    [TestMethod]
    public void absent_is_on()
    {
        Assert.AreEqual(1 | 2 | 4, readWith(() => { }), "an empty store: the three switches ON");
        Assert.AreEqual(1 | 2 | 4, readWith(() => P.Set("devMode", true)), "dev mode alone changes nothing");
        Assert.AreEqual(1 | 2 | 4, readWith(() => { P.Set("devMode", true); P.Set(MemoryFlags.MemCollectKey, 1); P.Set(MemoryFlags.CacheTrimKey, 1); P.Set(MemoryFlags.InvSkipBlockKey, 1); }), "stored 1s: ON");
    }

    [TestMethod]
    public void stored_0_acts_only_in_dev_mode()
    {
        Assert.AreEqual(2 | 4, readWith(() => { P.Set("devMode", true); P.Set(MemoryFlags.MemCollectKey, 0); }), "dev mode + 0 → MemCollect OFF alone");
        Assert.AreEqual(1 | 4, readWith(() => { P.Set("devMode", true); P.Set(MemoryFlags.CacheTrimKey, 0); }), "dev mode + 0 → CacheTrim OFF alone");
        Assert.AreEqual(1 | 2, readWith(() => { P.Set("devMode", true); P.Set(MemoryFlags.InvSkipBlockKey, 0); }), "dev mode + 0 → InvSkipBlock OFF alone");
        Assert.AreEqual(0, readWith(() => { P.Set("devMode", true); P.Set(MemoryFlags.MemCollectKey, 0); P.Set(MemoryFlags.CacheTrimKey, 0); P.Set(MemoryFlags.InvSkipBlockKey, 0); }), "dev mode + three 0s → all OFF (the walk's OFF tour)");
        Assert.AreEqual(1 | 2 | 4, readWith(() => { P.Set(MemoryFlags.MemCollectKey, 0); P.Set(MemoryFlags.CacheTrimKey, 0); P.Set(MemoryFlags.InvSkipBlockKey, 0); }), "stored 0s without dev mode act not");
    }

    [TestMethod]
    public void the_line()
    {
        Assert.AreEqual("flags memlean memcollect=1 cachetrim=1 invskipblock=1", MemoryFlags.flagsBody(7));
        Assert.AreEqual("flags memlean memcollect=0 cachetrim=1 invskipblock=0", MemoryFlags.flagsBody(2));
        Assert.AreEqual("flags memlean memcollect=1 cachetrim=0 invskipblock=1", MemoryFlags.flagsBody(5));
        foreach (int b in new[] { 0, 1, 2, 3, 4, 5, 6, 7 }) Assert.IsTrue(P1Perf.isValidLine("[P1] " + MemoryFlags.flagsBody(b)), "the [P1] grammar holds for " + b);
    }

    [TestMethod]
    public void own_keys()
    {
        var keys = new[] { MemoryFlags.MemCollectKey, MemoryFlags.CacheTrimKey, MemoryFlags.InvSkipBlockKey };
        Assert.AreEqual("flagMemCollect|flagCacheTrim|flagInvSkipBlock", string.Join("|", keys));
        Assert.IsTrue(Array.IndexOf(keys, ImgurlFlags.TrimHookKey) < 0, "not the TrimHook key");
        Assert.IsTrue(Array.IndexOf(keys, QuoteBox2Flags.SweepOnForgetKey) < 0, "not the SweepOnForget key");
    }
}
