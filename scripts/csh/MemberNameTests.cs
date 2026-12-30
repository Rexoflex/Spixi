// EXECUTED: the REAL MemberNameRule — when a name in the list of a private group is an address, and in which rooms that is looked at. With the message and the
// group of the real Ixian-Core: scripts/pins-avatarheal/run.mjs. Deliberate breaks: scripts/pins-avatarheal/breaks.mjs (kind csh).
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
        foreach (string a in new[] { V0, V2, "x" + V2, "x" + V0 })
        {
            Assert.IsTrue(MemberNameRule.isAddress(a), a);
            Assert.AreEqual("", MemberNameRule.orNone(a), a);
        }
    }

    [TestMethod]
    public void mn_a_name_stays()
    {
        foreach (string n in new[] { "Mia", "Ann 2026", "4711", "1234567890", "a_name_with_forty_eight_signs_and_no_blank_in_it_", "Žiga", "Damir " + V0, "(" + V0 + ")", V0 + ".", V2 + " ",
            V0.Substring(0, 24), V0 + V0, V0.Replace('6', '0'), V0.Replace('6', 'O'), V0.Replace('6', 'I'), V0.Replace('6', 'l') })
        {
            Assert.IsFalse(MemberNameRule.isAddress(n), n);
            Assert.AreEqual(n, MemberNameRule.orNone(n), n);
        }
        Assert.AreEqual("", MemberNameRule.orNone(""), "empty");
        Assert.AreEqual("", MemberNameRule.orNone(null), "null");
        Assert.IsFalse(MemberNameRule.isAddress("") || MemberNameRule.isAddress(null), "nothing is no address");
    }

    [TestMethod]
    public void mn_the_lengths()
    {
        foreach (var (n, is_) in new[] { (44, false), (45, true), (48, true), (66, true), (70, true), (71, false) }) Assert.AreEqual(is_, MemberNameRule.isAddress(new string('4', n)), n + " characters");
    }

    [TestMethod]
    public void mn_only_in_a_group_that_shows_its_members()
    {
        Assert.AreEqual("", MemberNameRule.ofRoom(V2, true), "an open private group");
        Assert.AreEqual("Mia", MemberNameRule.ofRoom("Mia", true), "a name there");
        Assert.AreEqual(V2, MemberNameRule.ofRoom(V2, false), "a bot room, or a group that hides its members: as it is");
        Assert.AreEqual("", MemberNameRule.ofRoom(null, true) + MemberNameRule.ofRoom(null, false), "no entry");
    }
}
