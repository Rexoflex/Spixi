// EXECUTED: the REAL S16PassRules.addStatusWord — the status name in MAUI's `Error adding record: <SecStatusCode>`.
// Shown: each name of the closed list gives itself and reaches the error line; every other text gives null (the caller then logs the type name).
// NOT shown: its caller (the Mac leg of WalletPassStore.secureSet, not compiled here): scripts/pins-macshare/a-share.mjs a5.
// Deliberate breaks: scripts/pins-macshare/breaks.mjs (kind csh).
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class AddStatusWordTests
{
    private const string Head = "Error adding record: ";
    private static readonly string[] Names = { "MissingEntitlement", "AuthFailed", "InteractionNotAllowed", "InteractionRequired", "NotAvailable",
        "NoDefaultKeychain", "UserCanceled", "Param", "Allocate", "DuplicateItem", "ItemNotFound" };

    [TestMethod]
    public void asw_each_name_of_the_list()
    {
        foreach (string n in Names)
        {
            Assert.AreEqual(n, S16PassRules.addStatusWord(Head + n));
            Assert.AreEqual("[WALLETPASS] write failed (" + n + ")", S16PassRules.writeFailedLine(S16PassRules.addStatusWord(Head + n)));
        }
    }

    [TestMethod]
    public void asw_a_name_outside_the_list_gives_null()
    {
        foreach (string n in new[] { "Success", "VerifyFailed", "-34018", "0", "", " ", "missingentitlement", "hunter2" })
        {
            Assert.IsTrue(S16PassRules.addStatusWord(Head + n) == null, n);
        }
    }

    [TestMethod]
    public void asw_another_shape_gives_null()
    {
        foreach (string? m in new[] { null, "", "Param", "Error adding record:Param", "error adding record: Param", "Error removing record: Param", " " + Head + "Param",
            Head + "Param ", Head + "Params", Head + "Param: hunter2", Head + "Param\n", Head + Head + "Param" })
        {
            Assert.IsTrue(S16PassRules.addStatusWord(m) == null, m ?? "null");
        }
    }
}
