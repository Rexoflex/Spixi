/* "Add again" on the Add contact card — the effects of AddAgainRules (ruling 2389: one button, delete + add), ONE entry for
 * both hosts of the card: ContactNewPage.onRequest (the standalone page) and HomePage.onShellContactRequest (the home shell).
 * The contact is found by C# from the address of the request (never a name or a flag of the page); the native confirmation is
 * SConfirm.askAsync (verb RemoveContact: this dialog removes a contact; outside every WebView, one at a time); the remove and the
 * add are ContactNewPage.addContactCore with the found entry; the open conversation of the removed entry is closed, as the
 * other remove sites close it. No key and no handshake field is written here. */
using IXICore;
using IXICore.Streaming;
using SPIXI.Lang;
using System;
using System.Threading.Tasks;

namespace SPIXI
{
    public static class SAddAgain
    {
        /** The offer word for the card's answer to checkAddress: "addagain" or "" (the switch OFF, or a row that is not offered);
         *  an offer is noted for this page and this routing address (AddAgainRules.noteOffer). */
        public static string offerWord(SpixiContentPage page, Friend known, string routing)
        {
            string word = AddAgainRules.offerWord(AddAgainFlags.On, snapshot(known));
            AddAgainRules.noteOffer(page, word.Length > 0 ? routing : "");
            return word;
        }

        /** Every checkAddress answer to this page replaces its last offer. */
        public static void forgetOffer(SpixiContentPage page) => AddAgainRules.noteOffer(page, "");

        /** The host's request for a known contact: true = handled here, false = the host gives its answer for a known contact. */
        public static bool tryStart(SpixiContentPage page, string address, ContactNewPage.AddContactOutcome outcome) =>
            AddAgainRules.tryStart(AddAgainFlags.On, outcome == ContactNewPage.AddContactOutcome.AlreadyContact, page, address, new Effects(page));

        private static AddAgainContact? snapshot(Friend? f) => f == null ? null
            : new AddAgainContact(f, (int)f.type, f.bot, f.approved, (int)f.state, f.pendingDeletion, f.nickname, f.walletAddress?.ToString() ?? "");

        private sealed class Effects : IAddAgainEffects
        {
            private readonly SpixiContentPage page;
            private string? sentName;
            public Effects(SpixiContentPage p) { page = p; }

            public AddAgainContact? find(string address) => snapshot(FriendList.getFriend(new ExtendedAddress(address).RoutingAddress));

            public Task<bool> confirm(string title, string text, string ok) => SConfirm.askAsync(page, SafetyRules.ConfirmVerb.RemoveContact, title, text, ok);

            public AddAgainRules.RunResult run(object entry, string address)
            {
                Friend old = (Friend)entry;
                SingleChatPage? chat = Utils.getChatPage(old);   // matched on the reference: resolved before the removal
                ContactNewPage.AddContactOutcome outcome = ContactNewPage.AddContactOutcome.RemoveFailed;
                try
                {
                    outcome = ContactNewPage.addContactCore(address, out sentName, old);
                }
                finally
                {
                    // the removed entry's conversation must not stay on screen, also after a throw; a lookup that throws counts as gone
                    bool gone = true;
                    try { gone = !ReferenceEquals(FriendList.getFriend(old.walletAddress), old); } catch (Exception) { }
                    if (chat != null && gone)
                    {
                        try { chat.popPageAsync(); } catch (Exception) { }
                    }
                }
                return outcome switch
                {
                    ContactNewPage.AddContactOutcome.Sent => AddAgainRules.RunResult.Sent,
                    ContactNewPage.AddContactOutcome.RemoveRefused => AddAgainRules.RunResult.Refused,
                    ContactNewPage.AddContactOutcome.RemoveFailed => AddAgainRules.RunResult.Failed,
                    _ => AddAgainRules.RunResult.Moved,
                };
            }

            public void answer(AddAgainRules.Answer a, string message)
            {
                if (a == AddAgainRules.Answer.Sent)
                {
                    if (page is ContactNewPage cnp) cnp.finishSent(sentName);
                    else Utils.sendUiCommand(page, "onRequestResult", "1", "");
                    return;
                }
                if (a == AddAgainRules.Answer.Group) page.displaySpixiAlert("", message, SpixiLocalization._SL("global-dialog-ok"));
                Utils.sendUiCommand(page, "onRequestResult", "0", message);
            }

            public string? text(string key) => SpixiLocalization._SL(key);

            public void log(string line) => IXICore.Meta.Logging.info(line);
        }
    }
}
