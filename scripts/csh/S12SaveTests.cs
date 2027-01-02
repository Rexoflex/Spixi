// The end of a save: saved, cancelled or failed (S11MediaRules.saveOutcome). Its callers need MAUI or WinUI: scripts/pins-s12/d-save.mjs.
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class S12SaveTests
{
    [TestMethod]
    public void file_saver_outcome_maps_to_ok_cancel_fail()
    {
        Assert.AreEqual(S11MediaRules.SaveOk, S11MediaRules.saveOutcome(true, false), "saved");
        Assert.AreEqual(S11MediaRules.SaveOk, S11MediaRules.saveOutcome(true, true), "saved wins (IsSuccessful = no exception)");
        Assert.AreEqual(S11MediaRules.SaveCancel, S11MediaRules.saveOutcome(false, true), "the picker closed");
        Assert.AreEqual(S11MediaRules.SaveFail, S11MediaRules.saveOutcome(false, false), "anything else");
        Assert.AreEqual("ok", S11MediaRules.SaveOk);
        Assert.AreEqual("cancel", S11MediaRules.SaveCancel);
        Assert.AreEqual("fail", S11MediaRules.SaveFail);
    }
}
