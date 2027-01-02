// The values of Spixi in Meta/AppEdition.cs, compiled with no SPIXI_NEXT: the names, the folder and the pages that the app has without that word.
// The values of Spixi Next are compiled and run by scripts/pins-next1/eval.mjs.
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;

[TestClass]
public class AppEditionTests
{
    [TestMethod]
    public void Spixi_NamesAndKeys()
    {
        Assert.AreEqual("Spixi", AppEdition.Name);
        Assert.AreEqual("Spixi", AppEdition.DataFolder);
        Assert.AreEqual("SpixiDesktopApp", AppEdition.WindowsInstanceKey);
        Assert.AreEqual(AppEdition.Name, DtTitleBarRules.Title);
    }

    [TestMethod]
    public void Spixi_PagesOfTheStore()
    {
        Assert.AreEqual("https://play.google.com/store/apps/details?id=com.ixilabs.spixi&reviewId=0", AppEdition.AndroidStorePage);
        Assert.AreEqual("https://www.spixi.io/download.html", AppEdition.UpdateHelpPage);
        Assert.IsTrue(AppEdition.IsStoreSpixi);
    }

    [TestMethod]
    public void Spixi_AboutShowsTheVersionAsItIs()
    {
        Assert.AreEqual("spixi-0.9.22", AppEdition.aboutVersion("spixi-0.9.22"));
    }
}
