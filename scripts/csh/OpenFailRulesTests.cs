// A message that Core could not decrypt — OpenFailRules of Spixi/Utils/OpenFailRules.cs, EXECUTED: every row of the new state
// table (contract § 1c) with every output; the switch OFF and a decrypted message give the old path only, over the whole grid;
// Core's own packets (contract § 1e: a one-byte id: the nickname of an add): no notice, every other output as in the old table;
// the failure test; the sender order (a group path first, then unknown, then bot); the notice id and SystemLineRules
// (isOpenFailNoticeId, isReservedId: one byte, nine bytes 08…, nine bytes not 08, sixteen bytes, null); the notice is a
// message for the unread rule and never takes a msgRead (the SingleChatPage line, modelled); the readable-copy sequence over a
// fake store; the log line (fixed words, no digit but 0|1); the switch block and the tenth Developer row.
// NOT shown: OpenFail.cs (the glue: Core's StreamMessage / Friend, Node.addMessageWithType, the localisation) and the one call in
// StreamProcessor.receiveData are MAUI- and Core-bound and not compiled here; scripts/pins-honesttick/b-cs.mjs holds their text.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text.RegularExpressions;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using S = SPIXI.OpenFailRules.Sender;

[TestClass]
public class OpenFailRulesTests
{
    private static readonly OpenFailRules.Outcome OLD = new OpenFailRules.Outcome(true, false, false, false, false, false, false);
    private static readonly S[] ALL = { S.Contact, S.NotApproved, S.Unknown, S.Bot, S.GroupPath };
    private static readonly bool[] TF = { true, false };

    private static OpenFailRules.Outcome O(bool notice, bool core) => new OpenFailRules.Outcome(false, false, false, notice, notice, notice, core);

    // ───────────── the state table (§ 1c), row by row ─────────────

    [TestMethod]
    public void row_contact_asks_a_receipt_newest_not_the_notice_gets_one_notice()
    {
        var chat = OpenFailRules.decide(true, true, S.Contact, true, true, false, false);
        Assert.AreEqual(O(true, false), chat, "chat: no store, no app receipt, ONE notice that notifies, counts unread and is read-bookkept; Core sent no receipt");
        Assert.IsFalse(chat.OldPath || chat.Store || chat.Receipt, "nothing under the message id, no receipt by the app");
        var random = OpenFailRules.decide(true, true, S.Contact, false, true, false, false);
        Assert.AreEqual(O(true, true), random, "a type Core answers itself: the same, and core-receipt=1 (Core's own receipt stays, known v1)");
    }

    [TestMethod]
    public void row_contact_newest_is_the_notice_gets_none()
    {
        Assert.AreEqual(O(false, false), OpenFailRules.decide(true, true, S.Contact, true, true, true, false), "chat: nothing at all");
        Assert.AreEqual(O(false, true), OpenFailRules.decide(true, true, S.Contact, false, true, true, false), "random type: nothing by the app; Core's receipt is logged");
    }

    [TestMethod]
    public void row_contact_header_asks_no_receipt_gets_none()
    {
        foreach (bool chatType in TF) foreach (bool newest in TF)
            Assert.AreEqual(O(false, false), OpenFailRules.decide(true, true, S.Contact, chatType, false, newest, false), "a receipt / typing (no receipt asked): nothing, no core receipt either (" + chatType + "," + newest + ")");
    }

    [TestMethod]
    public void row_not_approved_unknown_bot_group_path_get_no_notice()
    {
        foreach (S s in new[] { S.NotApproved, S.Unknown, S.Bot, S.GroupPath })
            foreach (bool chatType in TF) foreach (bool wants in TF) foreach (bool newest in TF)
            {
                var o = OpenFailRules.decide(true, true, s, chatType, wants, newest, false);
                Assert.IsFalse(o.OldPath || o.Store || o.Receipt || o.Notice || o.Notify || o.ReadBookkeeping, s + ": handled, nothing stored, no receipt, no notice");
                Assert.AreEqual(s == S.NotApproved && !chatType && wants, o.CoreReceipt, s + ": Core's own receipt only for a not-approved contact's non-chat type that asks one (Core skips an unknown sender and a bot)");
            }
    }

    [TestMethod]
    public void switch_off_or_not_failed_is_the_old_path_only_over_the_whole_grid()
    {
        int n = 0;
        foreach (S s in ALL) foreach (bool chatType in TF) foreach (bool wants in TF) foreach (bool newest in TF) foreach (bool own in TF)
        {
            Assert.AreEqual(OLD, OpenFailRules.decide(false, true, s, chatType, wants, newest, own), "switch OFF → the old path only (" + s + ")");
            Assert.AreEqual(OLD, OpenFailRules.decide(false, false, s, chatType, wants, newest, own), "switch OFF, decrypted → the old path only");
            Assert.AreEqual(OLD, OpenFailRules.decide(true, false, s, chatType, wants, newest, own), "decrypted → the old path only (" + s + ")");
            n += 3;
        }
        Assert.AreEqual(240, n, "every cell of the grid");
    }

    [TestMethod]
    public void exactly_the_two_contact_cells_get_a_notice_in_the_whole_grid()
    {
        var hits = new List<string>();
        foreach (bool on in TF) foreach (bool failed in TF) foreach (S s in ALL) foreach (bool chatType in TF) foreach (bool wants in TF) foreach (bool newest in TF)
        {
            var o = OpenFailRules.decide(on, failed, s, chatType, wants, newest, false);
            Assert.IsTrue(o.Notice == o.Notify && o.Notice == o.ReadBookkeeping, "Notify and ReadBookkeeping follow Notice");
            Assert.IsFalse(o.Store || o.Receipt, "never a row under the message id or an app receipt from this rule");
            Assert.IsTrue(o.OldPath == !(on && failed), "OldPath exactly when the switch is OFF or the message was decrypted");
            if (o.Notice) hits.Add(s + "," + chatType + "," + wants + "," + newest);
        }
        Assert.AreEqual("Contact,True,True,False|Contact,False,True,False", string.Join("|", hits), "a notice only for a contact that asks a receipt and whose newest row is not the notice");
    }

    // ───────────── Core's own packets (§ 1e) ─────────────

    [TestMethod]
    public void coreOwnId_is_one_byte_and_nothing_else()
    {
        foreach (int v in new[] { 0, 1, 2, 3, 4, 5, 6, 8, 10, 14, 255 })
            Assert.IsTrue(OpenFailRules.coreOwnId(new byte[] { (byte)v }), "one byte: one of Core's fixed ids (" + v + ")");
        for (int len = 0; len <= 40; len++)
            if (len != 1) Assert.IsFalse(OpenFailRules.coreOwnId(new byte[len]), len + " bytes → not Core's own");
        Assert.IsFalse(OpenFailRules.coreOwnId(Guid.NewGuid().ToByteArray()), "the id of a message of a person (a GUID)");
        Assert.IsFalse(OpenFailRules.coreOwnId(null), "null → not Core's own: the notice stays");
    }

    [TestMethod]
    public void row_contact_core_own_packet_gets_no_notice()
    {
        Assert.AreEqual(O(false, true), OpenFailRules.decide(true, true, S.Contact, false, true, false, true), "the nickname before the keys, a random type: no notice; core-receipt=1 as before");
        Assert.AreEqual(O(false, false), OpenFailRules.decide(true, true, S.Contact, true, true, false, true), "the nickname before the keys, read as chat: no notice, no receipt");
        Assert.AreEqual("[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=0 core-receipt=1", OpenFailRules.logLine(false, true), "the line of that case, the words unchanged");
    }

    [TestMethod]
    public void core_own_changes_only_the_notice_of_the_two_contact_cells()
    {
        var changed = new List<string>();
        foreach (bool on in TF) foreach (bool failed in TF) foreach (S s in ALL) foreach (bool chatType in TF) foreach (bool wants in TF) foreach (bool newest in TF)
        {
            var old = OpenFailRules.decide(on, failed, s, chatType, wants, newest, false);
            var own = OpenFailRules.decide(on, failed, s, chatType, wants, newest, true);
            Assert.IsFalse(own.Notice || own.Notify || own.ReadBookkeeping, "never a notice for a packet of Core's own");
            Assert.AreEqual(old with { Notice = false, Notify = false, ReadBookkeeping = false }, own, "every other output is the old one");
            if (old != own) changed.Add(s + "," + chatType + "," + wants + "," + newest);
        }
        Assert.AreEqual("Contact,True,True,False|Contact,False,True,False", string.Join("|", changed), "only the two cells that had a notice change");
    }

    // ───────────── the failure test and the sender ─────────────

    [TestMethod]
    public void decryptFailed_is_encrypted_and_not_decrypted()
    {
        Assert.IsTrue(OpenFailRules.decryptFailed(true, false), "encrypted, no originalData → failed");
        Assert.IsFalse(OpenFailRules.decryptFailed(true, true), "encrypted and decrypted → not failed");
        Assert.IsFalse(OpenFailRules.decryptFailed(false, false), "unencrypted (a request, a bot's signed message) → never failed");
        Assert.IsFalse(OpenFailRules.decryptFailed(false, true), "unencrypted → never failed");
    }

    [TestMethod]
    public void senderOf_group_path_then_unknown_then_bot_then_contact_or_not_approved()
    {
        foreach (bool known in TF) foreach (bool bot in TF) foreach (bool na in TF)
            Assert.AreEqual(S.GroupPath, OpenFailRules.senderOf(known, bot, na, true), "a group path wins over everything");
        foreach (bool bot in TF) foreach (bool na in TF)
            Assert.AreEqual(S.Unknown, OpenFailRules.senderOf(false, bot, na, false), "then an unknown sender");
        foreach (bool na in TF)
            Assert.AreEqual(S.Bot, OpenFailRules.senderOf(true, true, na, false), "then a bot (even one that looks approved)");
        Assert.AreEqual(S.Contact, OpenFailRules.senderOf(true, false, true, false), "a known approved normal 1:1 contact");
        Assert.AreEqual(S.NotApproved, OpenFailRules.senderOf(true, false, false, false), "a request, a contact not approved or not normal");
    }

    // ───────────── the notice id and the reserved ids ─────────────

    [TestMethod]
    public void noticeId_is_eight_then_the_eight_bytes()
    {
        byte[] eight = { 1, 2, 3, 4, 5, 6, 7, 255 };
        byte[] id = OpenFailRules.noticeId(eight);
        Assert.AreEqual("08010203040506" + "07ff", Convert.ToHexString(id).ToLowerInvariant(), "8 then the eight bytes, in order");
        Assert.IsFalse(ReferenceEquals(id, eight), "a new array");
        Assert.IsTrue(Regex.IsMatch(Convert.ToHexString(OpenFailRules.noticeId(new byte[8])).ToLowerInvariant(), "^08[0-9a-f]{16}$"), "the bridge hex the shell gates on");
        Assert.IsTrue(SystemLineRules.isOpenFailNoticeId(id) && SystemLineRules.isReservedId(id), "the shape, and reserved");
        foreach (byte[]? bad in new[] { null, new byte[0], new byte[7], new byte[9], new byte[16] })
        {
            bool threw = false;
            try { OpenFailRules.noticeId(bad!); } catch (ArgumentException) { threw = true; }
            Assert.IsTrue(threw, "not eight bytes → throws (" + (bad == null ? "null" : bad.Length.ToString()) + ")");
        }
    }

    [TestMethod]
    public void the_notice_shape_and_isReservedId()
    {
        byte[] n9 = { 8, 0, 0, 0, 0, 0, 0, 0, 0 };
        Assert.IsTrue(SystemLineRules.isOpenFailNoticeId(n9) && SystemLineRules.isReservedId(n9), "nine bytes 08… → the notice, reserved");
        foreach (int v in new[] { 0, 1, 7, 9, 128, 255 })
        {
            byte[] x = { (byte)v, 8, 8, 8, 8, 8, 8, 8, 8 };
            Assert.IsFalse(SystemLineRules.isOpenFailNoticeId(x) || SystemLineRules.isReservedId(x), "nine bytes not 08 → a real id: " + v);
        }
        foreach (int v in new[] { 0, 1, 4, 5, 7, 8, 255 })
            Assert.IsTrue(SystemLineRules.isReservedId(new byte[] { (byte)v }) && !SystemLineRules.isOpenFailNoticeId(new byte[] { (byte)v }), "one byte → reserved, not the notice: " + v);
        byte[] g = new byte[16]; g[0] = 8;
        Assert.IsFalse(SystemLineRules.isOpenFailNoticeId(g) || SystemLineRules.isReservedId(g), "sixteen bytes (a GUID), even 08… → a real id");
        foreach (int len in new[] { 8, 10 })
        {
            byte[] y = new byte[len]; y[0] = 8;
            Assert.IsFalse(SystemLineRules.isOpenFailNoticeId(y) || SystemLineRules.isReservedId(y), len + " bytes 08… → a real id");
        }
        Assert.IsFalse(SystemLineRules.isOpenFailNoticeId(null) || SystemLineRules.isReservedId(null), "null → neither");
        Assert.IsFalse(SystemLineRules.isOpenFailNoticeId(new byte[0]) || SystemLineRules.isReservedId(new byte[0]), "empty → neither");
    }

    [TestMethod]
    public void the_notice_counts_as_unread_and_never_takes_a_msgRead()
    {
        byte[] id = OpenFailRules.noticeId(new byte[] { 9, 9, 9, 9, 9, 9, 9, 9 });
        Assert.IsFalse(UnreadRule.isSystemLineId(id), "the unread rule's system lines are unchanged: the notice is not one");
        Assert.IsTrue(UnreadRule.countsAsUnread(FriendMessageType.standard, false, false, UnreadRule.isSystemLineId(id)), "a standard row from the peer: +1 unread, like a message");
        // the third argument of SingleChatPage.updateMessageReadStatus's sendsReadReceipt call, as the page writes it
        Assert.IsFalse(PrivacyRules.sendsReadReceipt(true, false, UnreadRule.isAddedToGroupLineId(id) || SystemLineRules.isOpenFailNoticeId(id)), "receipts on, not a bot: still no msgRead for the notice");
        byte[] real = new byte[16];
        Assert.IsTrue(PrivacyRules.sendsReadReceipt(true, false, UnreadRule.isAddedToGroupLineId(real) || SystemLineRules.isOpenFailNoticeId(real)), "a real message still gets its msgRead");
        Assert.IsFalse(PrivacyRules.sendsReadReceipt(true, false, UnreadRule.isAddedToGroupLineId(new byte[] { 7 }) || SystemLineRules.isOpenFailNoticeId(new byte[] { 7 })), "the {7} line keeps its rule");
    }

    // ───────────── the readable copy, over a fake store ─────────────

    /** Core's message list as the app reaches it: an id already held is refused ("already in message list"); the app's chat
     *  case stores the payload text and sends its receipt; the rule decides first for a failed copy. */
    private sealed class FakeChat
    {
        public readonly Dictionary<string, string> rows = new Dictionary<string, string>();
        public readonly List<string> receipts = new List<string>();
        public string? newest;
        private int seq;

        public void arrive(bool switchOn, string id, bool failed, string text, bool coreOwn = false)
        {
            var o = OpenFailRules.decide(switchOn, failed, S.Contact, true, true, newest != null && newest.StartsWith("08") && newest.Length == 18, coreOwn);
            if (o.OldPath)
            {
                if (!rows.ContainsKey(id)) { rows[id] = failed ? "" : text; newest = id; }
                receipts.Add(id);
                return;
            }
            Assert.IsFalse(o.Store || o.Receipt, "a failed copy stores nothing under its id and sends no receipt");
            if (o.Notice)
            {
                seq++;
                string nid = Convert.ToHexString(OpenFailRules.noticeId(BitConverter.GetBytes((long)seq))).ToLowerInvariant();
                rows[nid] = "A message could not be opened.";
                newest = nid;
            }
        }
    }

    [TestMethod]
    public void a_readable_copy_after_a_failed_one_is_stored_and_shown()
    {
        var c = new FakeChat();
        c.arrive(true, "X", true, "");
        Assert.IsFalse(c.rows.ContainsKey("X"), "the failed copy of X stores nothing under X");
        Assert.AreEqual(0, c.receipts.Count, "and no receipt names X");
        Assert.AreEqual(1, c.rows.Count, "one notice row");
        c.arrive(true, "Y", true, "");
        Assert.AreEqual(1, c.rows.Count, "a second failure right after the notice adds no second notice");
        c.arrive(true, "X", false, "hello");
        Assert.AreEqual("hello", c.rows["X"], "the readable copy of X is no duplicate: stored with its text (the old path)");
        Assert.AreEqual("X", string.Join(",", c.receipts), "and its receipt goes out once");
        c.arrive(true, "Z", true, "");
        Assert.AreEqual(3, c.rows.Count, "a failure after a real row adds a notice again");
        Assert.AreEqual(2, c.rows.Keys.Count(k => k.StartsWith("08") && k.Length == 18), "two notice rows in all");

        var add = new FakeChat();
        add.arrive(true, "05", true, "", true);
        Assert.AreEqual(0, add.rows.Count, "a new contact: the nickname that comes before the keys leaves the chat without a row");
        add.arrive(true, "X", true, "");
        Assert.AreEqual(1, add.rows.Count, "a message of a person that cannot be opened right after it keeps its row");
        add.arrive(true, "06", true, "", true);
        Assert.AreEqual(1, add.rows.Count, "the picture after it adds nothing");

        var off = new FakeChat();
        off.arrive(false, "X", true, "");
        off.arrive(false, "X", false, "hello");
        Assert.AreEqual("", off.rows["X"], "switch OFF (the base): the empty row holds X and the readable copy is refused as a duplicate");
        Assert.AreEqual("X,X", string.Join(",", off.receipts), "and the base sends a receipt for the copy it could not open");
    }

    // ───────────── the log line ─────────────

    [TestMethod]
    public void logLine_fixed_words_and_only_zero_or_one()
    {
        Assert.AreEqual("[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=1 core-receipt=0", OpenFailRules.logLine(true, false));
        Assert.AreEqual("[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=0 core-receipt=1", OpenFailRules.logLine(false, true));
        Assert.AreEqual("[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=0 core-receipt=0", OpenFailRules.logLine(false, false));
        Assert.AreEqual("[OPENFAIL] a message was not decrypted: no row and no receipt from the app; notice=1 core-receipt=1", OpenFailRules.logLine(true, true));
        foreach (bool a in TF) foreach (bool b in TF)
        {
            string l = OpenFailRules.logLine(a, b);
            Assert.IsTrue(Regex.IsMatch(l, "^\\[OPENFAIL\\] [a-z :;=-]*notice=[01] core-receipt=[01]$"), "fixed words: " + l);
            Assert.IsFalse(Regex.IsMatch(l, "[2-9]"), "no digit other than 0 | 1: " + l);
        }
    }

    // ───────────── the switch and the tenth row ─────────────

    [TestMethod]
    public void switch_rule_and_the_flags_line()
    {
        Assert.AreEqual("[FLAGS] openfail on=1", OpenFailFlags.flagsLine(true), "the line, ON");
        Assert.AreEqual("[FLAGS] openfail on=0", OpenFailFlags.flagsLine(false), "the line, OFF");
        Assert.AreEqual("flagOpenFail", OpenFailFlags.OnKey, "the key");
        var P = Preferences.Default;
        P.d.TryGetValue("devMode", out string? keepDev);
        P.d.TryGetValue(OpenFailFlags.OnKey, out string? keepKey);
        var L = IXICore.Meta.Logging.lines;
        string last() { lock (L) { return L[L.Count - 1]; } }
        void setup(bool? dev, int? stored)
        {
            P.d.Remove("devMode"); P.d.Remove(OpenFailFlags.OnKey);
            if (dev != null) P.Set("devMode", dev.Value);
            if (stored != null) P.Set(OpenFailFlags.OnKey, stored.Value);
            OpenFailFlags.read();
        }
        try
        {
            setup(false, null);
            Assert.IsTrue(OpenFailFlags.On && last() == "[FLAGS] openfail on=1", "absent → ON, the line says 1");
            setup(false, 0);
            Assert.IsTrue(OpenFailFlags.On && last() == "[FLAGS] openfail on=1", "a stored 0 outside dev mode is ignored → ON");
            setup(true, 0);
            Assert.IsTrue(!OpenFailFlags.On && last() == "[FLAGS] openfail on=0", "a stored 0 in dev mode → OFF, the line says 0");
            setup(true, 1);
            Assert.IsTrue(OpenFailFlags.On, "stored 1 in dev mode → ON");
            setup(true, 7);
            Assert.IsTrue(OpenFailFlags.On, "a stray value in dev mode → ON (only 0 turns it off)");
            setup(true, null);
            Assert.IsTrue(OpenFailFlags.On, "absent in dev mode → ON");
        }
        finally
        {
            P.d.Remove("devMode"); P.d.Remove(OpenFailFlags.OnKey);
            if (keepDev != null) P.d["devMode"] = keepDev;
            if (keepKey != null) P.d[OpenFailFlags.OnKey] = keepKey;
            OpenFailFlags.read();
        }
    }

    [TestMethod]
    public void the_tenth_developer_row()
    {
        var rows = SwitchRowRules.Rows;
        Assert.AreEqual(18, rows.Length, "eighteen Developer rows");
        Assert.AreEqual("addagain", rows[8].Name, "addagain stays the ninth");
        Assert.AreEqual(9, Array.FindIndex(rows, r => r.Name == "openfail"), "openfail is the tenth row (pushrow of fixb7 is the eleventh)");
        Assert.AreEqual(OpenFailFlags.OnKey, rows[9].Key, "its key is the switch const");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:openfail:0", out string key, out string tail) && key == "flagOpenFail" && tail == "0", "openfail:0 → flagOpenFail, tail 0");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:openfail:1", out key, out tail) && key == "flagOpenFail" && tail == "1", "openfail:1 → tail 1");
        // the near misses of the name (no colon, a longer name, upper case) are refused in SwitchRowTests.other_verbs_are_refused
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(OpenFailFlags.OnKey), "an absent key shows ON (the switch is ON by default)");
        string[] got = SwitchRowRules.positionsArg(k => k == OpenFailFlags.OnKey ? 0 : 1).Split(',');
        Assert.AreEqual("1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1", string.Join(",", got), "the tenth digit is the openfail row, and only it");
    }
}
