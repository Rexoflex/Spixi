// EXECUTED: the REAL MediaWordFlags of Spixi/Utils/SpixiFlags.cs (read, of, the two lazy properties, flagsLine, settingsWord,
// resendWord) over the stubbed Preferences / Logging of Stubs.cs + StubsS16.cs, with the REAL MediaAutoFlags.capWord beside it.
// Shown here: the two switches (their keys, absent = ON, a stored 0 acts only in dev mode, each its own key only, a throwing
// store = ON); the [FLAGS] line (fixed words, 0|1); the lazy read with ONE line per process; the settings word per switch and
// copy; the re-send rule: nothing is sent when two known reads of the copy agree, when the Resend switch is OFF, or when
// there is no word (MediaAutoFlags.AutoWord OFF), else the word of the copy read BACK; FAIL CLOSED: a copy that could not be
// read (null) is Off in both words, and no word is On unless a read said On.
// Also EXECUTED: the REAL Spixi/Meta/SAutoDownload.cs (compiled since review round 2): the reader loadPicturesRead (absent =
// On, a stored value, a throwing store = null with ONE error line of a fixed text and the exception TYPE), the old getter
// loadPictures (a throwing store = On: the INHERITED fail-open, recorded here, not changed) and the setter (the key
// photoAutoDlLoadPictures; a throwing store logs and does not throw).
// NOT shown: the two partials (SettingsPage.MediaWord.cs, SingleChatPage.MediaWord.cs) and the edited lines of
// SettingsPage.xaml.cs are MAUI-bound and not compiled here — that they call these members is pins-mediagate2/a-cs (text);
// what the two shells do with the word is pins-mediagate2/a-settings and a-chat.
// DELIBERATE BREAKS: scripts/pins-mediagate2/breaks-a.mjs (c1 … c16), one mutation each in a copy, then node scripts/run-csh.mjs.
using System;
using System.Collections.Generic;
using System.Reflection;
using System.Text.RegularExpressions;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;

[TestClass]
public class MediaWordTests
{
    private static Preferences P => Preferences.Default;
    private static List<string> Lines => IXICore.Meta.Logging.lines;

    private static void freshProcess()
    {
        typeof(MediaWordFlags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        typeof(MediaAutoFlags).GetField("state", BindingFlags.NonPublic | BindingFlags.Static)!.SetValue(null, -1);
        Lines.Clear();
    }

    /** One body over its own preference dictionary; the dictionary found is put back. */
    private static void store(Action body)
    {
        var before = new Dictionary<string, string>(P.d);
        try { P.d.Clear(); freshProcess(); body(); }
        finally { P.d.Clear(); foreach (var kv in before) P.d[kv.Key] = kv.Value; freshProcess(); }
    }

    private static int readWith(bool? dev, int? word, int? resend)
    {
        P.d.Clear();
        if (dev != null) P.Set("devMode", dev.Value);
        if (word != null) P.Set(MediaWordFlags.SettingsWordKey, word.Value);
        if (resend != null) P.Set(MediaWordFlags.ResendKey, resend.Value);
        Lines.Clear();
        int b = MediaWordFlags.read();
        Assert.AreEqual(0, Lines.Count, "read() logs nothing");
        return b;
    }

    /* ===================== the two switches ===================== */

    [TestMethod]
    public void flags_keys()
    {
        Assert.AreEqual("flagMediaSettingsWord", MediaWordFlags.SettingsWordKey);
        Assert.AreEqual("flagMediaWordResend", MediaWordFlags.ResendKey);
    }

    [TestMethod]
    public void flags_absent_is_on()
    {
        store(() =>
        {
            foreach (bool? dev in new bool?[] { null, false, true })
            {
                Assert.AreEqual(3, readWith(dev, null, null), "no key (dev " + dev + ") → both ON");
            }
            foreach (int v in new[] { 1, 2, -1, int.MaxValue, int.MinValue })
            {
                Assert.AreEqual(3, readWith(true, v, v), "stored " + v + " in dev mode → both ON: only a 0 turns one off");
            }
        });
    }

    [TestMethod]
    public void flags_stored_zero_acts_only_in_dev_mode()
    {
        store(() =>
        {
            Assert.AreEqual(2, readWith(true, 0, null), "dev on + settings 0 → the settings word OFF, the re-send ON");
            Assert.AreEqual(1, readWith(true, null, 0), "dev on + resend 0 → the re-send OFF, the settings word ON");
            Assert.AreEqual(0, readWith(true, 0, 0), "dev on + both 0 → both OFF");
            Assert.AreEqual(3, readWith(false, 0, 0), "dev off + both 0 → both ON");
            Assert.AreEqual(3, readWith(null, 0, 0), "dev absent + both 0 → both ON");
        });
    }

    [TestMethod]
    public void flags_bits_from_stored_values()
    {
        Assert.AreEqual(3, MediaWordFlags.of(false, 0, 0), "dev off: a stored 0 does not act");
        Assert.AreEqual(0, MediaWordFlags.of(true, 0, 0));
        Assert.AreEqual(1, MediaWordFlags.of(true, 1, 0), "bit 1 = the settings word");
        Assert.AreEqual(2, MediaWordFlags.of(true, 0, 1), "bit 2 = the re-send");
        Assert.AreEqual(3, MediaWordFlags.of(true, 1, 1));
    }

    [TestMethod]
    public void flags_own_switches()
    {
        store(() =>
        {
            P.d.Clear();
            P.Set("devMode", true);
            P.Set(MediaAutoFlags.AutoWordKey, 0);
            P.Set(ImgurlFlags.MediaOriginKey, 0);
            P.Set(MemoryFlags.CacheTrimKey, 0);
            Assert.AreEqual(3, MediaWordFlags.read(), "another switch's stored 0 leaves both ON");
            P.d.Clear();
            P.Set("devMode", true);
            P.Set(MediaWordFlags.SettingsWordKey, 0);
            P.Set(MediaWordFlags.ResendKey, 0);
            Assert.AreEqual(0, MediaWordFlags.read(), "their own 0 turns each off");
            Assert.AreEqual(1, MediaAutoFlags.read(), "…and leaves the chat word's switch ON");
        });
    }

    /** The stub throws by a null dictionary, so the FIRST read (devMode) throws. */
    [TestMethod]
    public void flags_a_throwing_store_is_on()
    {
        Preferences was = Preferences.Default;
        try
        {
            Preferences.Default = new Preferences { d = null! };
            freshProcess();
            Assert.AreEqual(3, MediaWordFlags.read(), "a throwing store: both ON");
            Assert.AreEqual(0, Lines.Count, "read() logs nothing on a throw");
            Assert.IsTrue(MediaWordFlags.SettingsWord, "the property: ON");
            Assert.IsTrue(MediaWordFlags.Resend, "the property: ON");
        }
        finally
        {
            Preferences.Default = was;
            freshProcess();
        }
    }

    [TestMethod]
    public void flags_line_text()
    {
        Assert.AreEqual("[FLAGS] mediaword settings=0 resend=0", MediaWordFlags.flagsLine(0));
        Assert.AreEqual("[FLAGS] mediaword settings=1 resend=0", MediaWordFlags.flagsLine(1));
        Assert.AreEqual("[FLAGS] mediaword settings=0 resend=1", MediaWordFlags.flagsLine(2));
        Assert.AreEqual("[FLAGS] mediaword settings=1 resend=1", MediaWordFlags.flagsLine(3));
        var grammar = new Regex(@"^\[FLAGS\] mediaword settings=[01] resend=[01]\z");
        foreach (int b in new[] { 0, 1, 2, 3, 4, 7, -1, int.MaxValue, int.MinValue })
        {
            Assert.IsTrue(grammar.IsMatch(MediaWordFlags.flagsLine(b)), "fixed words and 0|1 for " + b);
        }
    }

    [TestMethod]
    public void flags_read_lazily_one_line()
    {
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(MediaWordFlags.SettingsWordKey, 0);
            Assert.AreEqual(0, Lines.Count, "nothing read or logged before the first use");
            Assert.IsFalse(MediaWordFlags.SettingsWord);
            Assert.IsTrue(MediaWordFlags.Resend);
            P.Set(MediaWordFlags.SettingsWordKey, 1);
            P.Set(MediaWordFlags.ResendKey, 0);
            Assert.IsFalse(MediaWordFlags.SettingsWord, "a store change after the first read acts at the next start");
            Assert.IsTrue(MediaWordFlags.Resend, "a store change after the first read acts at the next start");
            Assert.AreEqual("[FLAGS] mediaword settings=0 resend=1", string.Join("|", Lines), "ONE line, at the first read");
        });
        store(() =>
        {
            Assert.IsTrue(MediaWordFlags.Resend, "absent: ON");
            Assert.IsTrue(MediaWordFlags.SettingsWord, "absent: ON");
            Assert.AreEqual("[FLAGS] mediaword settings=1 resend=1", string.Join("|", Lines));
        });
    }

    /* ===================== the settings word ===================== */

    /** The Settings page appends settingsWord(SettingsWord, the copy as read) to its setCaps list. */
    [TestMethod]
    public void settings_word_follows_the_copy_and_its_switch()
    {
        store(() =>
        {
            Assert.AreEqual(",mediaAutoOn", MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, true), "switch ON by default: the copy's On is told");
            Assert.AreEqual(",mediaAutoOff", MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, false), "switch ON by default: the copy's Off is told");
        });
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(MediaWordFlags.SettingsWordKey, 0);
            foreach (bool? copy in new bool?[] { true, false, null })
            {
                Assert.AreEqual("", MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, copy), "switch OFF: no word (the shell reads its own key), whatever the copy says");
            }
        });
    }

    /** Fail closed: a copy that could not be read never shows On; On needs a read that said On. */
    [TestMethod]
    public void settings_word_unknown_copy_is_off()
    {
        Assert.AreEqual(",mediaAutoOff", MediaWordFlags.settingsWord(true, null), "unknown copy, switch ON: the Off word");
        Assert.AreEqual("", MediaWordFlags.settingsWord(false, null), "unknown copy, switch OFF: no word");
        store(() =>
        {
            Assert.AreEqual(",mediaAutoOff", MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, null), "unknown copy, the switch read from the store (ON by default): the Off word");
        });
        foreach (bool on in new[] { false, true })
            foreach (bool? copy in new bool?[] { true, false, null })
            {
                Assert.AreEqual(on && copy == true, MediaWordFlags.settingsWord(on, copy) == ",mediaAutoOn", "On only for the switch ON and a read that said On (" + on + ", " + copy + ")");
                Assert.AreEqual(MediaAutoFlags.capWord(on, copy == true), MediaWordFlags.settingsWord(on, copy), "the word of capWord with an unknown copy as Off (" + on + ", " + copy + ")");
            }
    }

    /* ===================== the re-send rule ===================== */

    [TestMethod]
    public void resend_nothing_when_the_copy_did_not_change()
    {
        foreach (bool v in new[] { false, true })
        {
            Assert.AreEqual("", MediaWordFlags.resendWord(true, v, v, true), "unchanged copy (" + v + "): nothing is sent");
        }
    }

    [TestMethod]
    public void resend_nothing_with_its_switch_off()
    {
        Assert.AreEqual("", MediaWordFlags.resendWord(false, true, false, true), "Resend OFF, On → Off: nothing is sent (the old path)");
        Assert.AreEqual("", MediaWordFlags.resendWord(false, false, true, true), "Resend OFF, Off → On: nothing is sent (the old path)");
    }

    [TestMethod]
    public void resend_nothing_without_a_word()
    {
        Assert.AreEqual("", MediaWordFlags.resendWord(true, true, false, false), "the chat word's switch OFF, On → Off: no word, nothing is sent");
        Assert.AreEqual("", MediaWordFlags.resendWord(true, false, true, false), "the chat word's switch OFF, Off → On: no word, nothing is sent");
    }

    [TestMethod]
    public void resend_word_is_the_new_copy()
    {
        Assert.AreEqual(",mediaAutoOff", MediaWordFlags.resendWord(true, true, false, true), "On → Off: the Off word");
        Assert.AreEqual(",mediaAutoOn", MediaWordFlags.resendWord(true, false, true, true), "Off → On: the On word");
        var shape = new Regex(@"^(,mediaAuto(On|Off))?\z");
        foreach (bool r in new[] { false, true })
            foreach (bool a in new[] { false, true })
                foreach (bool b in new[] { false, true })
                    foreach (bool w in new[] { false, true })
                    {
                        string word = MediaWordFlags.resendWord(r, a, b, w);
                        Assert.IsTrue(shape.IsMatch(word), "the shape of '" + word + "'");
                        Assert.AreEqual(r && a != b && w, word.Length > 0, "sent only with the switch ON, a changed copy and a word (" + r + ", " + a + ", " + b + ", " + w + ")");
                    }
    }

    /** Fail closed: with a read that failed, the page is told the Off word, or On only when the read-back said On. */
    [TestMethod]
    public void resend_unknown_read_sends_off_or_a_known_on_read_back()
    {
        Assert.AreEqual(",mediaAutoOff", MediaWordFlags.resendWord(true, null, null, true), "both reads unknown: the Off word");
        Assert.AreEqual(",mediaAutoOff", MediaWordFlags.resendWord(true, true, null, true), "On, then an unknown read-back: the Off word, never On");
        Assert.AreEqual(",mediaAutoOff", MediaWordFlags.resendWord(true, false, null, true), "Off, then an unknown read-back: the Off word");
        Assert.AreEqual(",mediaAutoOff", MediaWordFlags.resendWord(true, null, false, true), "unknown, then a read-back of Off: the Off word");
        Assert.AreEqual(",mediaAutoOn", MediaWordFlags.resendWord(true, null, true, true), "unknown, then a read-back of On: the On word of that read");
        foreach (bool? a in new bool?[] { true, false, null })
            foreach (bool? b in new bool?[] { true, false, null })
            {
                Assert.AreEqual("", MediaWordFlags.resendWord(false, a, b, true), "Resend OFF: nothing, also with an unknown read (" + a + ", " + b + ")");
                Assert.AreEqual("", MediaWordFlags.resendWord(true, a, b, false), "no word (the chat word's switch OFF): nothing, also with an unknown read (" + a + ", " + b + ")");
            }
    }

    /** The whole rule over the three states of each read: On is sent only from a read-back that said On. */
    [TestMethod]
    public void resend_never_on_without_a_read_back_of_on()
    {
        var states = new bool?[] { true, false, null };
        foreach (bool r in new[] { false, true })
            foreach (bool w in new[] { false, true })
                foreach (bool? a in states)
                    foreach (bool? b in states)
                    {
                        string word = MediaWordFlags.resendWord(r, a, b, w);
                        string at = " (" + r + ", " + a + ", " + b + ", " + w + ")";
                        bool send = r && w && !(a != null && b != null && a == b);
                        Assert.AreEqual(send, word.Length > 0, "sent with both switches ON unless two known reads agree" + at);
                        if (send) Assert.AreEqual(b == true ? ",mediaAutoOn" : ",mediaAutoOff", word, "the word of the read-back, an unknown one as Off" + at);
                        if (b != true) Assert.IsFalse(word == ",mediaAutoOn", "never On without a read-back of On" + at);
                    }
    }

    /** The whole rule with both switches read from the store: the stored 0 of each one stops the re-send. */
    [TestMethod]
    public void resend_reads_both_switches()
    {
        store(() =>
        {
            Assert.AreEqual(",mediaAutoOff", MediaWordFlags.resendWord(MediaWordFlags.Resend, true, false, MediaAutoFlags.AutoWord), "both ON by default");
        });
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(MediaWordFlags.ResendKey, 0);
            Assert.AreEqual("", MediaWordFlags.resendWord(MediaWordFlags.Resend, true, false, MediaAutoFlags.AutoWord), "Resend stored 0 in dev mode");
        });
        store(() =>
        {
            P.Set("devMode", true);
            P.Set(MediaAutoFlags.AutoWordKey, 0);
            Assert.AreEqual("", MediaWordFlags.resendWord(MediaWordFlags.Resend, true, false, MediaAutoFlags.AutoWord), "the chat word's switch stored 0 in dev mode");
        });
    }

    /* ===================== the copy: SAutoDownload (the real file) ===================== */

    private const string CopyKey = "photoAutoDlLoadPictures";
    private static List<string> Errors => IXICore.Meta.Logging.errors;

    /** A store whose every read and write throws (the stub's dictionary is null): the body runs, the store is put back. */
    private static void throwingStore(Action body)
    {
        Preferences was = Preferences.Default;
        try { Preferences.Default = new Preferences { d = null! }; lock (Errors) { Errors.Clear(); } body(); }
        finally { Preferences.Default = was; lock (Errors) { Errors.Clear(); } }
    }

    /** Fail closed at the source: a read that throws is unknown (null), logged once with a fixed text and the TYPE only. */
    [TestMethod]
    public void reader_a_throwing_store_is_unknown()
    {
        throwingStore(() =>
        {
            Assert.IsTrue(SAutoDownload.loadPicturesRead == null, "a throwing store: the reader gives null (unknown)");
            Assert.AreEqual(1, Errors.Count, "one error line");
            Assert.AreEqual("SAutoDownload.loadPicturesRead get failed: NullReferenceException", Errors[0], "a fixed text and the exception TYPE");
        });
    }

    /** INHERITED, recorded: the old getter fails OPEN (On) on a throwing store; this batch reads the copy through the reader. */
    [TestMethod]
    public void old_getter_a_throwing_store_is_on_inherited()
    {
        throwingStore(() =>
        {
            Assert.IsTrue(SAutoDownload.loadPictures, "a throwing store: the old getter gives true (inherited fail-open)");
            Assert.AreEqual(1, Errors.Count, "one error line");
            Assert.AreEqual("SAutoDownload.loadPictures get failed: NullReferenceException", Errors[0], "a fixed text and the exception TYPE");
        });
    }

    [TestMethod]
    public void reader_absent_is_on()
    {
        store(() =>
        {
            Assert.IsTrue(SAutoDownload.loadPicturesRead == true, "no key: the reader gives true");
            Assert.IsTrue(SAutoDownload.loadPictures, "no key: the old getter gives true");
        });
    }

    [TestMethod]
    public void reader_stored_value()
    {
        store(() =>
        {
            P.Set(CopyKey, false);
            Assert.IsTrue(SAutoDownload.loadPicturesRead == false, "a stored false: the reader gives false");
            Assert.IsFalse(SAutoDownload.loadPictures, "a stored false: the old getter gives false");
            P.Set(CopyKey, true);
            Assert.IsTrue(SAutoDownload.loadPicturesRead == true, "a stored true: the reader gives true");
            P.Set("photoAutoDownload", "False");
            Assert.IsTrue(SAutoDownload.loadPicturesRead == true, "the other key of the class is not read");
        });
    }

    /** The setter stores the value under the key the reader reads; a throwing store logs (TYPE only) and does not throw. */
    [TestMethod]
    public void setter_stores_the_value()
    {
        store(() =>
        {
            SAutoDownload.loadPictures = false;
            Assert.AreEqual("False", P.d.TryGetValue(CopyKey, out var v0) ? v0 : "<absent>", "false is stored under " + CopyKey);
            Assert.AreEqual(1, P.d.Count, "one key written");
            SAutoDownload.loadPictures = true;
            Assert.AreEqual("True", P.d.TryGetValue(CopyKey, out var v1) ? v1 : "<absent>", "true is stored under " + CopyKey);
        });
        throwingStore(() =>
        {
            SAutoDownload.loadPictures = false;   // must not throw
            Assert.AreEqual(1, Errors.Count, "one error line");
            Assert.AreEqual("SAutoDownload.loadPictures set failed: NullReferenceException", Errors[0], "a fixed text and the exception TYPE");
        });
    }
}
