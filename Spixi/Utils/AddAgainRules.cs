/* "Add again" on the Add contact card (ruling 2389: one button, delete + add) — the PURE half: which stored contact is offered
 * the button, the texts of the native confirmation, the one log line, and the driver that runs one request (one at a time;
 * nothing is removed or sent before a native yes; the contact is looked up again after the yes). No MAUI, no Core type: the
 * harness runs it (scripts/csh/AddAgainRulesTests.cs). SAddAgain.cs gives the driver its effects (FriendList, SConfirm, the
 * page); the remove and the add are ContactNewPage.addContactCore with the entry: the app's own Remove of a contact, then the
 * add tail of the re-add of a deleted contact. */
using System;
using System.Runtime.CompilerServices;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI;

/** One stored contact as the rule reads it: Core's FriendType / FriendState as ints, the stored entry as an opaque handle. */
public sealed record AddAgainContact(object Entry, int Type, bool Bot, bool Approved, int State, bool PendingDeletion, string? Nick, string Address);

/** What the driver needs from the app. find: the stored contact of an address (null = none or unreadable). confirm: the native
 *  dialog (true only for an OK). run: ContactNewPage.addContactCore with this entry as the contact to add again. answer: the
 *  page's answer. text: the localisation lookup. log: ixian.log. */
public interface IAddAgainEffects
{
    AddAgainContact? find(string address);
    Task<bool> confirm(string title, string text, string ok);
    AddAgainRules.RunResult run(object entry, string address);
    void answer(AddAgainRules.Answer answer, string message);
    string? text(string key);
    void log(string line);
}

public static class AddAgainRules
{
    /** The 6th argument of the existing push onKnownAddress that tells the card to show "Add again". */
    public const string OfferWord = "addagain";

    // Core's FriendType.Normal and FriendState.RequestSent / Approved (Ixian-Core Friend.cs, the pin 097341a).
    public const int TypeNormal = 0;
    public const int StateRequestSent = 0;
    public const int StateApproved = 2;

    public enum RunResult { Sent, Refused, Moved, Failed }
    public enum Answer { Unlatch, Group, Sent, Failed }

    /** True only for a normal contact (not a bot, not a group or another type) that the user approved or asked for, and that
     *  is not waiting for its deletion. A request received and not accepted, an ignored or unknown state: false. */
    public static bool mayOffer(bool switchOn, AddAgainContact? c) =>
        switchOn && c != null && !c.PendingDeletion && c.Type == TypeNormal && !c.Bot && c.Approved
        && (c.State == StateApproved || c.State == StateRequestSent);

    public static string offerWord(bool switchOn, AddAgainContact? c) => mayOffer(switchOn, c) ? OfferWord : "";

    /** The short form of an address the card uses (truncateAddressMiddle: 6 + "…" + 6). */
    public static string shortAddress(string? a)
    {
        string s = a ?? "";
        return s.Length <= 13 ? s : s.Substring(0, 6) + "…" + s.Substring(s.Length - 6);
    }

    /** The stored name; no name, or an address as the name → the short address of the contact. Cleaned by SafetyRules.dialogName. */
    public static string dialogName(string? nick, string? address)
    {
        string n = MemberNameRule.shown(nick).Trim();
        return SafetyRules.dialogName(n.Length == 0 || n == (address ?? "") ? null : n, shortAddress(address));
    }

    private static string fill(string? t, string name)
    {
        string s = t ?? "";
        try { return string.Format(s, name); } catch (FormatException) { return s + " " + name; }
    }

    /** The native confirmation (title, text, OK label) and the group message; the name only ever reaches a {0} argument. */
    public static (string title, string text, string ok) confirmTexts(string name, Func<string, string?> sl) =>
        (fill(sl("contact-new-addagain-title"), name), fill(sl("contact-new-addagain-text"), name), sl("contact-new-addagain-ok") ?? "");

    public static string groupText(string name, Func<string, string?> sl) => fill(sl("contact-new-addagain-group"), name);

    /** The line after a remove or add that did not finish (the contact may be gone): never a quiet un-latch. */
    public static string failedText(string name, Func<string, string?> sl) => fill(sl("contact-new-addagain-failed"), name);

    /** The one line a yes writes: `[ADDAGAIN] sent|group|moved|failed` (fixed words; never a name or an address). */
    public static string logLine(RunResult r) => "[ADDAGAIN] " + r switch
    {
        RunResult.Sent => "sent",
        RunResult.Refused => "group",
        RunResult.Moved => "moved",
        _ => "failed",
    };

    /* The page's last offer: the routing address the page's last checkAddress answer offered "Add again" for ("" = none). A
     * request runs only for that address on that page; a "no" keeps the offer (the button stays usable), the remove clears it.
     * So a Send of a known address whose check this page has not been answered for gets the answer for a known contact, not
     * the confirmation. Limit: the offer stays until the page's next checkAddress answer (the home shell keeps it across
     * visits of its Add contact panel; a Send inside the 250 ms check delay of a field set back to that address reaches the
     * native confirmation, which still names the contact and the deletion). */
    private static readonly ConditionalWeakTable<object, string> offered = new ConditionalWeakTable<object, string>();

    public static void noteOffer(object page, string routing)
    {
        lock (offered) { offered.AddOrUpdate(page, routing ?? ""); }
    }

    private static bool hasOffer(object page, string address)
    {
        lock (offered)
        {
            return offered.TryGetValue(page, out string? r) && r.Length > 0 && string.Equals(r, address, StringComparison.Ordinal);
        }
    }

    private static int busy;

    /** True while a request runs (from the confirmation to the answer). */
    public static bool isBusy => Volatile.Read(ref busy) != 0;

    /** One request for a known contact from `page`. False = not ours: the switch OFF, another outcome, an address the page's last
     *  answer did not offer the button for, no stored contact, a row that is not offered — the host gives its answer for a known
     *  contact. True = handled here: a second request while one runs is answered Unlatch and changes nothing; else the
     *  confirmation runs (the answer and the work come later, on the caller's context). */
    public static bool tryStart(bool switchOn, bool alreadyContact, object page, string? address, IAddAgainEffects fx)
    {
        if (!switchOn || !alreadyContact || string.IsNullOrEmpty(address) || !hasOffer(page, address)) return false;
        AddAgainContact? c;
        try { c = fx.find(address); } catch (Exception) { return false; }
        if (!mayOffer(switchOn, c)) return false;
        if (Interlocked.CompareExchange(ref busy, 1, 0) != 0)
        {
            try { fx.answer(Answer.Unlatch, ""); } catch (Exception) { }
            return true;
        }
        _ = runOne(c!, page, address, fx);
        return true;
    }

    private static async Task runOne(AddAgainContact c, object page, string address, IAddAgainEffects fx)
    {
        try
        {
            string name = dialogName(c.Nick, c.Address);
            var (title, text, ok) = confirmTexts(name, fx.text);
            if (title.Length == 0 || text.Length == 0 || ok.Length == 0)
            {
                fx.answer(Answer.Unlatch, "");   // a missing text: no dialog that does not say what it deletes
                return;
            }
            bool yes = false;
            try { yes = await fx.confirm(title, text, ok); } catch (Exception) { yes = false; }
            if (!yes)
            {
                fx.answer(Answer.Unlatch, "");
                return;
            }
            AddAgainContact? now = null;
            try { now = fx.find(address); } catch (Exception) { now = null; }
            RunResult r;
            if (now == null || !ReferenceEquals(now.Entry, c.Entry) || !mayOffer(true, now)) r = RunResult.Moved;
            else
            {
                noteOffer(page, "");   // the remove starts: the row's offer is spent
                try { r = fx.run(c.Entry, address); } catch (Exception) { r = RunResult.Failed; }
            }
            try { fx.log(logLine(r)); } catch (Exception) { }
            if (r == RunResult.Sent) fx.answer(Answer.Sent, "");
            else if (r == RunResult.Refused) fx.answer(Answer.Group, groupText(name, fx.text));
            else if (r == RunResult.Failed) fx.answer(Answer.Failed, failedText(name, fx.text));
            else fx.answer(Answer.Unlatch, "");
        }
        catch (Exception)
        {
            try { fx.answer(Answer.Unlatch, ""); } catch (Exception) { }
        }
        finally
        {
            Volatile.Write(ref busy, 0);
        }
    }
}
