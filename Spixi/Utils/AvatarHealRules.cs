/* The pictures of the contacts after a restore: whom the app asks, when, and how often. A backup holds the contacts and the own picture,
 * and not the pictures of the contacts; a contact sends his picture by himself only with the keys and when he changes it.
 *   the round  — one time after a restore, contact by contact: "send me your picture". Who answers gets the own picture, one time. Not
 *                before he answers: Core sends a message again every 2.5 seconds while the contact is online and no receipt comes, and a
 *                contact whose keys do not fit the backup sends none.
 *   the chat   — a 1:1 chat opens and there is no picture of the contact: the same question, at most one time in 24 hours for each contact.
 * Both use the messages that Core has for pictures; a picture that comes goes the way of every received picture.
 * No MAUI type and no Core type: the harness runs it (scripts/csh/AvatarHealTests.cs). The app half is SAvatarHeal. */
using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;

namespace SPIXI;

/* One switch; OFF = nothing is asked, nothing is sent, and a restore leaves no mark. Absent = ON; a stored 0 acts only in dev mode
 * (S16PassRules.effectiveFlag); a store that throws keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words
 * and 0|1 only. */
public static class AvatarHealFlags
{
    public const string OnKey = "flagAvatarHeal";
    public static bool On { get; private set; } = true;

    internal static void read()
    {
        try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(OnKey, 1)); } catch (Exception) { On = true; }
        try { Logging.info(flagsLine(On)); } catch (Exception) { }
    }

    public static string flagsLine(bool on) => "[FLAGS] avatarheal on=" + (on ? 1 : 0);
}

/** What the rules know of a contact. `Keys` = Core's handshake status, `Leaving` = he waits for his removal, `Self` = the user himself. */
public readonly record struct HealContact(string Address, bool Normal, bool Bot, bool Approved, int Keys, bool Leaving, bool Self);

/** What the rules need of the app. `ask` and `sendOwn` do not throw; a throw of another one ends the pass. */
public interface IAvatarHealEffects
{
    /** The node runs, a wallet is open and a network node is connected. */
    bool ready();
    /** The clock of the device, in seconds. */
    long now();
    /** Milliseconds that only go up. */
    long tick();
    List<HealContact> contacts();
    bool hasPicture(string address);
    bool hasOwnPicture();
    void ask(string address);
    void sendOwn(string address);
    /** A value that no backup takes and that the account wipe removes; "" = none. */
    string load(string key);
    void save(string key, string value);
}

public sealed class AvatarHeal
{
    /** The round: "" = none is due; Start = it is due, nobody was served; else the address of the last contact that was served. */
    public const string MarkKey = "avatarheal", Start = "start";
    /** Who was asked in the last 24 hours, and while a round is due, since the restore: `<address> <seconds>`, joined by ','. */
    public const string AskedKey = "avatarasked";
    /** Who gets the own picture: `<address> 0` = he was asked, `<address> 1` = he answered; joined by ','. */
    public const string OwnKey = "avatarown";
    /** One contact in this time at most (the loop of the node, which calls `step`, waits 2.5 seconds between two passes). */
    public const int PaceMs = 2000;
    public const long AskAgainSeconds = 24 * 60 * 60;
    private const int KeysFinished = 3;

    private readonly IAvatarHealEffects app;
    private const long Waits = 0, Due = 1;
    private readonly object gate = new object();   // the marks: the loop of the node, the load of a page and a message that comes in
    private long? served;

    public AvatarHeal(IAvatarHealEffects app) => this.app = app;

    /** An approved 1:1 contact with finished keys: no bot, no group, not the user himself, not one that leaves. */
    public static bool serves(HealContact c) =>
        c.Normal && !c.Bot && c.Approved && c.Keys >= KeysFinished && !c.Leaving && !c.Self && !string.IsNullOrEmpty(c.Address);

    /** Another account: nothing from before counts. Also with the switch OFF. */
    public void clear()
    {
        lock (gate)
        {
            foreach (string key in new[] { MarkKey, AskedKey, OwnKey }) app.save(key, "");
        }
    }

    /** An account came back from a backup: a round is due. */
    public void restored()
    {
        lock (gate)
        {
            clear();
            if (AvatarHealFlags.On) app.save(MarkKey, Start);
        }
    }

    /** One pass, one contact: the question to the next one in the order of the addresses, so that the round goes on after a new start of the
     *  app where it stopped; when all were asked, the own picture to one who answered. */
    public void step()
    {
        if (!AvatarHealFlags.On) return;
        string mark = app.load(MarkKey);
        string? due = parse(app.load(OwnKey)).Where(o => o.number == Due).Select(o => o.address).FirstOrDefault();
        if ((mark == "" && due == null) || (served is long last && app.tick() - last < PaceMs) || !app.ready()) return;

        List<string> contacts = app.contacts().Where(serves).Select(c => c.Address).ToList();
        if (mark != "")
        {
            string after = mark == Start ? "" : mark;
            string? next = contacts.Where(a => string.CompareOrdinal(a, after) > 0).Min(StringComparer.Ordinal);
            if (next != null)
            {
                served = app.tick();
                question(next);
                moveMark(mark, next);
                return;
            }
            // nobody was asked yet: the list can be empty because it could not be read, so the round stays due
            if (mark != Start) moveMark(mark, "");
        }

        if (due == null) return;
        served = app.tick();
        change(OwnKey, rows => rows.RemoveAll(o => o.address == due) > 0);
        if (contacts.Contains(due) && app.hasOwnPicture()) app.sendOwn(due);
    }

    /** A chat was opened. A contact with no picture gives an empty answer, so "no picture" alone must not ask again. */
    public void chatOpened(HealContact c)
    {
        if (AvatarHealFlags.On && serves(c) && !app.hasPicture(c.Address) && app.ready()) question(c.Address);
    }

    /** A picture came from a contact, or his answer that he has none: his keys fit, so he can get the own one. */
    public void answered(string address)
    {
        if (!AvatarHealFlags.On || app.load(OwnKey) == "") return;
        change(OwnKey, rows =>
        {
            int i = rows.FindIndex(o => o.address == address);
            if (i < 0 || rows[i].number == Due) return false;
            rows[i] = (address, Due);
            return true;
        });
    }

    /** The contact is gone: his rows go. The mark stays, it is only a place in the order. */
    public void forget(string address)
    {
        foreach (string key in new[] { AskedKey, OwnKey }) change(key, rows => rows.RemoveAll(r => r.address == address) > 0);
    }

    /** At most one time a day, noted before it goes out: two callers do not both ask, and a fast answer finds the row of the own picture. */
    private void question(string address)
    {
        if (!claimQuestion(address)) return;
        if (app.load(MarkKey) != "" && app.hasOwnPicture()) change(OwnKey, rows => { rows.Add((address, Waits)); return true; });
        app.ask(address);
    }

    /** true = he was not asked in the last 24 hours, or in a round, not since the restore. Outside a round a time
     *  after now (the clock was set back) does not count. */
    private bool claimQuestion(string address)
    {
        long now = app.now();
        bool free = false, round = app.load(MarkKey) != "";
        change(AskedKey, rows =>
        {
            if (!round) rows.RemoveAll(a => a.number > now || now - a.number >= AskAgainSeconds);
            free = !rows.Exists(a => a.address == address);
            if (free) rows.Add((address, now));
            return free;
        });
        return free;
    }

    /** Only from the mark that was read: an account wipe in between has the last word. */
    private void moveMark(string from, string to)
    {
        lock (gate)
        {
            if (app.load(MarkKey) == from) app.save(MarkKey, to);
        }
    }

    /** Reads the rows of `key`; `edit` answers whether they are stored again. */
    private void change(string key, Func<List<(string address, long number)>, bool> edit)
    {
        lock (gate)
        {
            List<(string address, long number)> rows = parse(app.load(key));
            if (edit(rows)) app.save(key, string.Join(",", rows.Select(r => r.address + " " + r.number.ToString(CultureInfo.InvariantCulture))));
        }
    }

    /** Parts that are not `<address> <number>` are left out. */
    private static List<(string address, long number)> parse(string stored)
    {
        List<(string, long)> rows = new List<(string, long)>();
        foreach (string part in stored.Split(','))
        {
            string[] two = part.Split(' ');
            if (two.Length == 2 && two[0] != "" && long.TryParse(two[1], NumberStyles.None, CultureInfo.InvariantCulture, out long number)) rows.Add((two[0], number));
        }
        return rows;
    }
}
