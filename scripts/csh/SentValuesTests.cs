// What the document of Chat info has got (Spixi/Utils/SentValues.cs). The page itself (ContactDetails.updateScreen) needs MAUI:
// scripts/pins-onerow1/b-cs.mjs reads that each push stands behind a question. Deliberate breaks: scripts/pins-onerow1/breaks.mjs.
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class SentValuesTests
{
    [TestMethod]
    public void the_same_value_goes_out_one_time()
    {
        var s = new SentValues();
        Assert.IsTrue(s.changed("name", "Ada"), "the first one");
        for (int tick = 0; tick < 30; tick++) Assert.IsTrue(!s.changed("name", "Ada"), "tick " + tick);
    }

    [TestMethod]
    public void another_value_goes_out_and_so_does_the_way_back()
    {
        var s = new SentValues();
        s.changed("name", "Ada");
        Assert.IsTrue(s.changed("name", "Ada L."), "changed");
        Assert.IsTrue(s.changed("name", "Ada"), "back again");
        Assert.IsTrue(s.changed("name", "ada"), "the case counts");
    }

    [TestMethod]
    public void an_empty_value_is_a_value()
    {
        var s = new SentValues();
        Assert.IsTrue(s.changed("photo", ""), "no photo: the page is told one time");
        Assert.IsTrue(!s.changed("photo", ""), "and not again");
        Assert.IsTrue(!s.changed("photo", null), "null reads as empty");
        Assert.IsTrue(s.changed("photo", "a.jpg?1"), "the photo came");
        Assert.IsTrue(s.changed("photo", ""), "the photo went");
    }

    [TestMethod]
    public void each_name_has_its_own_memory()
    {
        var s = new SentValues();
        s.changed("name", "x");
        Assert.IsTrue(s.changed("photo", "x"), "another thing with the same value");
        s.forget("name");
        Assert.IsTrue(s.changed("name", "x"), "forgotten: again");
        Assert.IsTrue(!s.changed("photo", "x"), "only that one");
    }

    [TestMethod]
    public void a_new_document_gets_everything()
    {
        var s = new SentValues();
        s.changed("name", "Ada"); s.changed("payments", "row"); s.due("presence", "1700000000", 31000, 1000);
        s.clear();
        Assert.IsTrue(s.changed("name", "Ada"), "name");
        Assert.IsTrue(s.changed("payments", "row"), "payments");
        Assert.IsTrue(s.due("presence", "1700000000", 31000, 1001), "presence");
    }

    [TestMethod]
    public void a_relative_text_goes_out_again_after_its_time()
    {
        var s = new SentValues();
        Assert.IsTrue(s.due("presence", "1700000000", 31000, 5000), "first");
        Assert.IsTrue(!s.due("presence", "1700000000", 31000, 35999), "before the time");
        Assert.IsTrue(s.due("presence", "1700000000", 31000, 36000), "at the time");
        Assert.IsTrue(!s.due("presence", "1700000000", 31000, 40000), "counted from the last push");
        Assert.IsTrue(s.due("presence", "1700000300", 31000, 40001), "another value at once");
        Assert.IsTrue(s.due("presence", "1700000300", 31000, 100), "the clock of the device went back: no long silence");
    }

    [TestMethod]
    public void a_value_that_is_only_looked_at_is_not_remembered()
    {
        var s = new SentValues();
        Assert.IsTrue(!s.holds("photo", "a.jpg?1"), "not there");
        Assert.IsTrue(!s.holds("photo", "a.jpg?1"), "looking did not store it: a failed read is tried again");
        s.note("photo", "a.jpg?1");
        Assert.IsTrue(s.holds("photo", "a.jpg?1"), "noted");
    }
}
