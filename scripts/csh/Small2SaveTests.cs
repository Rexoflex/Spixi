// small2 — which end of the photo viewer's Save the user hears (S11MediaRules.saveFailed): every code but a saved photo, a cancel and a sheet that tells nothing.
using System.Linq;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class Small2SaveTests
{
    [TestMethod]
    public void only_an_end_without_a_file_is_told()
    {
        string told = string.Join(" ", new[] { "parse", "nomsg", "notfile", "nopath", "lookup", "ok", "cancel", "fail", "gallery", BackupSaveRules.Unknown }.Where(S11MediaRules.saveFailed));
        Assert.AreEqual("parse nomsg notfile nopath lookup fail", told);
    }
}
