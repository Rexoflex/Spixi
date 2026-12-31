// EXECUTED: the REAL MemberNameRule — when a name in the list of a private group is an address, and in which rooms that is looked at. An address with signs around
// it: ScanfixTests.cs. With the message and the group of the real Ixian-Core: scripts/pins-avatarheal/run.mjs. Deliberate breaks: scripts/pins-avatarheal/breaks.mjs (kind csh).
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class MemberNameTests
{
    // one address of version 0 and one of the length of the later versions
    private const string V0 = "16LUmwUnU9M4Wn92nrvCStj83LDCRwvAaSio6Xtb3yvqqqCCz", V2 = "3MWWFvdqDrTDwBFYzpaVCbVuQvQStCM7tRNkpdkZFFNP5UEtQBqV7ydVctCSXvWzS";

    [TestMethod]
    public void mn_an_address_is_no_name()
    {
        foreach (string a in new[] { V0, V2, "x" + V2, "x" + V0, V0 + V0 }) Assert.AreEqual("", MemberNameRule.shown(a), a);
    }

    [TestMethod]
    public void mn_a_name_stays()
    {
        foreach (string n in new[] { "Mia", "Ann 2026", "4711", "1234567890", "a_name_with_forty_eight_signs_and_no_blank_in_it_", "Žiga", "Damir " + V0,
            V0.Substring(0, 24), V0.Replace('6', '0'), V0.Replace('6', 'O'), V0.Replace('6', 'I'), V0.Replace('6', 'l') })
            Assert.AreEqual(n, MemberNameRule.shown(n), n);
        Assert.AreEqual("", MemberNameRule.shown(""), "empty");
        Assert.AreEqual("", MemberNameRule.shown(null), "null");
    }

    [TestMethod]
    public void mn_the_lengths()
    {
        foreach (var (n, is_) in new[] { (39, false), (40, true), (48, true), (66, true), (200, true) }) Assert.AreEqual(is_, MemberNameRule.shown(new string('4', n)) == "", n + " characters");
    }

    [TestMethod]
    public void mn_only_in_a_private_group()
    {
        Assert.AreEqual("", MemberNameRule.ofRoom(V2, true), "a private group");
        Assert.AreEqual("Mia", MemberNameRule.ofRoom("Mia", true), "a name there");
        Assert.AreEqual(V2, MemberNameRule.ofRoom(V2, false), "a bot room: as it is");
        Assert.AreEqual("", MemberNameRule.ofRoom(null, true) + MemberNameRule.ofRoom(null, false), "no entry");
    }
}
