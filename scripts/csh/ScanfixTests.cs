// EXECUTED: MemberNameRule.shown, the shown name of a contact wherever C# itself writes it, with its callers that have no MAUI in them (the notice, "Add again", the line of a group), and
// AuditRules.readAll, the read of a picked file. The callers that the harness cannot compile (SConfirm.textsFor, SPayments.recipientDisplay, MiniAppPage, DownloadsIndex): scripts/pins-scanfix/c-cs.mjs.
// Deliberate breaks: scripts/pins-scanfix/breaks.mjs (kind csh).
using System;
using System.IO;
using System.Linq;
using IXICore.Streaming;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;

[TestClass]
public class ScanfixTests
{
    // made up: the shape of an address of version 0 and of the later versions
    private const string V0 = "16LUmwUnU9M4Wn92nrvCStj83LDCRwvAaSio6Xtb3yvqqqCCz", V2 = "4rNvvJTfDNhx8pDJfTZFjSVLnwFsWtWCH4bDZLRoMFtxSJRfnKZqfg5Q8V5YqWzLm", OWN = "3MWWFvdqDrTDwBFYzpaVCbVuQvQStCM7tRNkpdkZFFNP5UEtQBqV7ydVctCSXvWzS";
    private static readonly string[] ADDRESSES = { V0, V2, "x" + V2, " " + V0 + " ", V2.Substring(0, 20) + "\u200B" + V2.Substring(20), "\u202E" + V0 + "\u202C", V2 + "\uFE0F", V0.Substring(0, 9) + "\u00AD" + V0.Substring(9), "\U000E0041" + V2, "\u3164" + V2, V2 + ".", "\"" + V0 + "\"", "🦊" + V2, V2.Substring(0, 30) + "\uE000" + V2.Substring(30), V2.Substring(0, 6) + "\u0301" + V2.Substring(6), V2.Substring(0, 30) + "\u200A" + V2.Substring(30), V2 + "abcdefg", OWN };
    private static readonly string[] NAMES = { "Mia", "Žiga Čuček", "Дмитрий", "王小明", "محمد علي", "\u200Fשרה", "🦊", "👨‍👩‍👧", "❤️", "4711", "DJ 4711", "SuperNiceNickname2fromMeAgain5", "Anna Maria Johanna van der Westhuizen 123", "a_name_with_forty_eight_signs_and_no_blank_in_it_", "Mia " + V0, " Bob ", "johannes.sebastian.baumgartner@universitaet-frankfurt.de", "Anna-Katharina-Johanna-Sophie-Margarethe-Brandt-Baumgartner" };

    // the texts of BOTH rules: scripts/pins-scanfix/names.mjs reads these two lists from here (one text in double quotes on each line; the only escape is \uXXXX), so realNick of the pages runs on the same ones
    private static readonly string[] SIGNED_NAMES =
    {
        "Johannes.Sebastian.Baumgartner7@universitaet-frankfurt.test",
        "Anna-Katharina-Johanna-Sophie-Margarethe-Brandt-1987",
        "Margarethe-Johanna-Brandt-Baumgartner-1987-Bern",
        "1FC-Bayern-Muenchen-Fan-aus-Rosenheim-und-Traunstein",
        "Anna.Katharina.Margarethe.Brandt.Baumgartner.24-12-1987",
        "ANNA-MARTHA-BRANDT-4-BAUMGARTNER-7-MARGARETHE-SCHUBERT",
        "anna.katharina.brandt4@baumgartner7.margarethe-schubert.test",
        "Kn1ghtPfTheEastAndTheWestAndTheSouth9ab",
        "Kn1ghtPfTheEastAndTheWestAndTheSouth9ab.",
        "Anna\u2009Katharina\u2009Johanna\u2009Brandt\u2009Baumgartner\u2009Schubert\u20097",
        "Anna\u202FKatharina\u202FJohanna\u202FBrandt\u202FBaumgartner\u202FBern",
    };
    // the shape of an address; the last three are what a person can write too: with signs and digits in two places the rule cannot tell them apart
    private static readonly string[] SIGNED_ADDRESSES =
    {
        "4rNvvJTfDNhx8pDJfTZFjSVLnwFsWtWCH4bDZLRoMFtxSJRfnKZqfg5Q8V5YqWzLm.",
        "(16LUmwUnU9M4Wn92nrvCStj83LDCRwvAaSio6Xtb3yvqqqCCz)",
        "16LUmwUnU-9M4Wn92nrv-CStj83LDCR-wvAaSio6Xtb-3yvqqqCCz",
        "16LUmwUnU\u20099M4Wn92nrvCStj83LDCR\u202FwvAaSio6Xtb3yvqqqCCz\u2003",
        "16LUmwUnU\u20289M4Wn92nrvCStj83LDCRwvAaSio6Xtb3yvqqqCCz",
        "Kn1ghtPfTheEastAndTheWestAndTheSouth9abc",
        "Kn1ghtPfTheEastAndTheWestAndTheSouth9abc.",
        "Johannes4.Sebastian.Baumgartner7@universitaet-frankfurt.test",
    };

    [TestMethod]
    public void sf_a_text_with_signs()
    {
        foreach (string n in SIGNED_NAMES) Assert.AreEqual(n, MemberNameRule.shown(n), n);
        foreach (string a in SIGNED_ADDRESSES) Assert.AreEqual("", MemberNameRule.shown(a), a);
    }

    [TestMethod]
    public void sf_a_name_stays_an_address_is_no_name()
    {
        foreach (string n in NAMES) Assert.AreEqual(n, MemberNameRule.shown(n), n);
        foreach (string a in ADDRESSES) Assert.AreEqual("", MemberNameRule.shown(a), a);
        foreach (string? s in new[] { null, "", " ", "\u200B", "\u3164\u2800", "\u2066 \u2069" }) Assert.AreEqual("", MemberNameRule.shown(s), "nothing to see");
    }

    [TestMethod]
    public void sf_a_notice_names_the_contact_by_his_own_address()
    {
        string of(string? nick) => SNotificationPrefs.displayNameFor(new Friend { nickname = nick, walletAddress = new IXICore.Address(OWN) });
        foreach (string a in ADDRESSES) Assert.AreEqual("3MWWFv…vWzS", of(a), a);
        Assert.AreEqual("Mia", of("Mia"), "a name");
        Assert.AreEqual("SuperNiceNickname2fromMeAgain5", of("SuperNiceNickname2fromMeAgain5"), "one long word has no form of an address");
        Assert.AreEqual("", of(""), "no name: no prefix");
    }

    [TestMethod]
    public void sf_a_question_and_the_line_of_a_group()
    {
        foreach (string a in ADDRESSES)
        {
            Assert.AreEqual("3MWWFv…SXvWzS", AddAgainRules.dialogName(a, OWN), "add again: " + a);
            Assert.AreEqual(GroupAvatarRule.addedLineText("").key, GroupAvatarRule.addedLineText(a).key, "the line of a group: " + a);
        }
        Assert.AreEqual("Mia", AddAgainRules.dialogName(" Mia ", OWN) , "a name");
        Assert.AreEqual("Mia", GroupAvatarRule.addedLineText(" Mia ").arg, "a name");
    }

    // a stream as a cloud provider gives it: `part` bytes at one read at most; the length can be missing
    private sealed class Parts : MemoryStream
    {
        private readonly int part;
        private readonly bool length;
        public Parts(byte[] b, int part, bool length) : base(b) { this.part = part; this.length = length; }
        public override bool CanSeek => length;
        public override long Length => length ? base.Length : throw new NotSupportedException();
        public override int Read(byte[] buffer, int offset, int count) => base.Read(buffer, offset, Math.Min(count, part));
        public override int Read(Span<byte> buffer) => base.Read(buffer.Slice(0, Math.Min(buffer.Length, part)));
        public override void CopyTo(Stream destination, int bufferSize) { byte[] b = new byte[bufferSize]; int n; while ((n = Read(b, 0, b.Length)) > 0) destination.Write(b, 0, n); }
    }

    private sealed class Broken : MemoryStream
    {
        public Broken() : base(new byte[10]) { }
        public override void CopyTo(Stream destination, int bufferSize) => throw new IOException("gone");
        public override int Read(byte[] buffer, int offset, int count) => throw new IOException("gone");
    }

    [TestMethod]
    public void sf_a_picked_file_is_read_whole()
    {
        byte[] file = Enumerable.Range(0, 300000).Select(i => (byte)(i * 7 + i / 256)).ToArray();
        foreach (int part in new[] { 1000, 65536, int.MaxValue })
            foreach (bool length in new[] { true, false })
                Assert.IsTrue(AuditRules.readAll(new Parts(file, part, length)).SequenceEqual(file), part + " at a time, " + (length ? "with" : "without") + " a length");
        Assert.AreEqual(0, AuditRules.readAll(new Parts(Array.Empty<byte>(), 10, false)).Length, "an empty file");
        Assert.IsTrue(AuditRules.readAll(new Parts(file.Take(777).ToArray(), 100, true)).SequenceEqual(file.Take(777)), "a cut file is what is there");
        try { AuditRules.readAll(new Broken()); Assert.IsTrue(false, "a broken stream is told"); } catch (IOException) { }
    }
}
