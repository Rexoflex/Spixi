// EXECUTED: the REAL AvatarHealRules (whom the app asks for a picture after a restore and at a chat with no picture, how often, the marks over a restart, the
// wipe, the switch) over a model of the app; the marks go through the REAL SLocalOnlyStore. The same with the real Ixian-Core: scripts/pins-avatarheal/run.mjs.
// Deliberate breaks: scripts/pins-avatarheal/breaks.mjs (kind csh).
using IXICore.Meta;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;

[TestClass]
public class AvatarHealTests
{
    private sealed class Model : IAvatarHealEffects
    {
        public bool Connected = true, Own = true;
        public long Now = 1_800_000_000, Tick = 50;
        public List<HealContact> List = new();
        public HashSet<string> Pictures = new();
        public List<string> Sent = new();
        public Dictionary<string, string> Marks = new();
        public bool RealStore;
        public bool ready() => Connected;
        public long now() => Now;
        public long tick() => Tick;
        public List<HealContact> contacts() => List;
        public bool hasPicture(string a) => Pictures.Contains(a);
        public bool hasOwnPicture() => Own;
        public Action AtAsk = () => { };
        public void ask(string a) { lock (Sent) Sent.Add("ask " + a); AtAsk(); }
        public void sendOwn(string a) => Sent.Add("own " + a);
        public int Saves, SlowMs;
        public string load(string k) { string v; lock (Marks) v = read(k); if (SlowMs > 0) Thread.Sleep(SlowMs); return v; }   // the sleep stands between the read and what is made of it
        private string read(string k) => RealStore ? SLocalOnlyStore.get(k) : Marks.TryGetValue(k, out var v) ? v : "";
        public void save(string k, string v) { lock (Marks) { Saves++; write(k, v); } }
        private void write(string k, string v) { if (RealStore) SLocalOnlyStore.set(k, v); else if (v == "") Marks.Remove(k); else Marks[k] = v; }
        public string take() { string s = string.Join(" ", Sent); Sent.Clear(); return s; }
    }

    private static HealContact c(string a, bool normal = true, bool bot = false, bool approved = true, int keys = 3, bool leaving = false, bool self = false) => new(a, normal, bot, approved, keys, leaving, self);
    private static Model model(params string[] a) => new() { List = a.Select(x => c(x)).ToList() };
    private static string pass(AvatarHeal h, Model m, int ms = AvatarHeal.PaceMs) { m.Tick += ms; h.step(); return m.take(); }

    /** Every contact answers, then as many passes as it needs. */
    private static string all(AvatarHeal h, Model m)
    {
        var s = new List<string>();
        for (int i = 0; i < 50; i++) { string x = pass(h, m); if (x == "") continue; s.Add(x); if (x.StartsWith("ask ")) h.answered(x.Substring(4)); }
        return string.Join(" ", s);
    }

    [TestMethod]
    public void ah_who_is_asked()
    {
        Assert.IsTrue(AvatarHeal.serves(c("A")), "an approved contact with finished keys");
        Assert.IsFalse(AvatarHeal.serves(c("A", normal: false)), "a group or another type");
        Assert.IsFalse(AvatarHeal.serves(c("A", bot: true)), "a bot");
        Assert.IsFalse(AvatarHeal.serves(c("A", approved: false)), "not approved");
        foreach (int keys in new[] { 0, 1, 2 }) Assert.IsFalse(AvatarHeal.serves(c("A", keys: keys)), "keys not finished: " + keys);
        Assert.IsFalse(AvatarHeal.serves(c("A", leaving: true)), "he waits for his removal");
        Assert.IsFalse(AvatarHeal.serves(c("A", self: true)), "the user himself");
        Assert.IsFalse(AvatarHeal.serves(c("")), "no address");
        var m = new Model { List = { c("A", bot: true), c("B", approved: false), c("C"), c("D", normal: false), c("E", keys: 2), c("F", self: true), c("G", leaving: true) } };
        var h = new AvatarHeal(m);
        h.restored();
        Assert.AreEqual("ask C own C", all(h, m), "the round, and nobody else");
        foreach (HealContact x in m.List) { m.Marks.Clear(); h.chatOpened(x); }
        Assert.AreEqual("ask C", m.take(), "an open chat");
    }

    [TestMethod]
    public void ah_no_restore_no_message()
    {
        var m = model("A", "B"); var h = new AvatarHeal(m);
        h.answered("A");
        for (int i = 0; i < 20; i++) Assert.AreEqual("", pass(h, m), "an ordinary start, and a picture that came");
        Assert.AreEqual(0, m.Marks.Count, "and no mark");
        h.chatOpened(m.List[0]); h.answered("A");
        Assert.AreEqual("ask A", m.take() + pass(h, m) + pass(h, m), "an open chat asks, and its answer brings no own picture");
    }

    [TestMethod]
    public void ah_the_own_picture_only_after_an_answer()
    {
        var m = model("A", "B", "C"); var h = new AvatarHeal(m);
        h.restored();
        Assert.AreEqual("ask A ask B ask C", string.Join(" ", pass(h, m), pass(h, m), pass(h, m)), "the questions first");
        Assert.AreEqual("", pass(h, m) + pass(h, m), "nobody answered: no picture goes out");
        h.answered("B"); h.answered("Z");
        Assert.AreEqual("own B", pass(h, m), "to him who answered");
        h.answered("B"); h.answered("B");
        Assert.AreEqual("", pass(h, m) + pass(h, m), "one time, also when he sends more pictures");
        h = new AvatarHeal(m);
        m.Now += 9 * AvatarHeal.AskAgainSeconds;
        h.answered("A"); h.answered("C");
        int saves = m.Saves;
        h.answered("A"); h.answered("C"); h.answered("Z");
        Assert.AreEqual(saves, m.Saves, "a contact who repeats his picture writes nothing");
        Assert.AreEqual("own A", pass(h, m), "days and a new start later");
        Assert.AreEqual("", pass(h, m, 100), "not two at once");
        m.List.RemoveAll(x => x.Address == "C");
        Assert.AreEqual("", pass(h, m) + m.load(AvatarHeal.OwnKey), "a contact who is gone gets nothing, and his row goes");
        h.restored(); pass(h, m); h.answered("A"); h.restored();
        Assert.AreEqual("", m.load(AvatarHeal.OwnKey), "another restore: an answer from before it does not count");
    }

    [TestMethod]
    public void ah_one_contact_in_a_pass_and_not_too_soon()
    {
        var m = model("C", "A", "B"); var h = new AvatarHeal(m);
        h.restored();
        Assert.AreEqual("ask A", pass(h, m), "the order of the addresses");
        Assert.AreEqual("", pass(h, m, 0) + pass(h, m, AvatarHeal.PaceMs - 1), "a pass too soon");
        Assert.AreEqual("ask B", pass(h, m, 1), "the next one when the time is over");
        Assert.AreEqual("ask C", pass(h, m), "the last one");
        Assert.AreEqual("", pass(h, m), "the end");
        Assert.AreEqual("", m.load(AvatarHeal.MarkKey), "the mark is gone");
        var many = model(Enumerable.Range(0, 200).Select(i => "P" + i.ToString("D3")).ToArray()); h = new AvatarHeal(many);
        h.restored();
        long from = many.Tick; var sent = new List<string>();
        for (int i = 0; i < 20000; i++) { many.Tick += 100; h.step(); Assert.IsTrue(many.Sent.Count <= 1, "one message in a pass"); foreach (string x in many.Sent) { sent.Add(x); if (x[0] == 'a') h.answered(x.Substring(4)); if (sent.Count == 400) i = 20000; } many.Sent.Clear(); }
        Assert.AreEqual(400, sent.Distinct().Count(), "200 contacts, each asked one time and each one picture");
        Assert.AreEqual("", many.load(AvatarHeal.MarkKey) + many.load(AvatarHeal.OwnKey), "nothing is left");
        Assert.IsTrue(many.Tick - from >= 399 * 2000, "400 messages need more than thirteen minutes");
    }

    [TestMethod]
    public void ah_not_before_the_connection()
    {
        var m = model("A"); var h = new AvatarHeal(m); m.Connected = false;
        h.restored();
        Assert.AreEqual("", pass(h, m) + pass(h, m), "no connection");
        h.chatOpened(m.List[0]);
        Assert.AreEqual("", m.take() + m.load(AvatarHeal.AskedKey), "an open chat neither asks nor counts as asked");
        m.Connected = true;
        Assert.AreEqual("ask A", pass(h, m), "then the round");
        m.Connected = false; h.answered("A");
        Assert.AreEqual("", pass(h, m), "an answer that came over the push server");
        m.Connected = true;
        Assert.AreEqual("own A", pass(h, m), "is not lost");
    }

    [TestMethod]
    public void ah_goes_on_after_a_new_start()
    {
        string dir = Path.Combine(Path.GetTempPath(), "csh-avatarheal-" + Guid.NewGuid().ToString("N"));
        var folder = SLocalOnlyStore.folder;
        Directory.CreateDirectory(dir);
        try
        {
            SLocalOnlyStore.folder = () => dir; SLocalOnlyStore.resetForTests();
            var m = model("A", "B", "C"); m.RealStore = true;
            var h = new AvatarHeal(m);
            AvatarHeal start() { SLocalOnlyStore.resetForTests(); return new AvatarHeal(m); }
            h.restored();
            h = start();
            Assert.AreEqual("ask A", pass(h, m), "a stop right after the restore");
            h = start();
            Assert.AreEqual("ask B", pass(h, m), "a new start goes on with the next one");
            m.List.RemoveAll(x => x.Address == "B");
            h = start();
            Assert.AreEqual("ask C", pass(h, m), "also when the last one is gone");
            pass(h, m);
            h = start();
            Assert.AreEqual("", pass(h, m) + SLocalOnlyStore.get(AvatarHeal.MarkKey), "a finished round does not come back");
            h.answered("A");
            h = start();
            Assert.AreEqual("own A", pass(h, m), "an answer is kept over a new start");
            h.restored();
            pass(h, m);
            Assert.IsTrue(SLocalOnlyStore.get(AvatarHeal.MarkKey) != "" && SLocalOnlyStore.get(AvatarHeal.AskedKey) != "" && SLocalOnlyStore.get(AvatarHeal.OwnKey) != "", "three marks");
            SLocalOnlyStore.clearAll();
            h = start();
            Assert.AreEqual("", pass(h, m) + SLocalOnlyStore.get(AvatarHeal.MarkKey) + SLocalOnlyStore.get(AvatarHeal.AskedKey) + SLocalOnlyStore.get(AvatarHeal.OwnKey), "the account wipe takes them all");
        }
        finally { SLocalOnlyStore.folder = folder; SLocalOnlyStore.resetForTests(); try { Directory.Delete(dir, true); } catch (Exception) { } }
    }

    [TestMethod]
    public void ah_a_wipe_in_the_middle_has_the_last_word()
    {
        var m = model("A", "B"); var h = new AvatarHeal(m);
        h.restored();
        m.AtAsk = () => m.Marks.Clear();
        pass(h, m);
        Assert.AreEqual(0, m.Marks.Count, "wiped while a contact was asked: no mark comes back");
        m.AtAsk = () => { };
        h.restored();
        pass(h, m);
        m.AtAsk = () => m.Marks.Clear();
        pass(h, m);
        Assert.AreEqual(0, m.Marks.Count, "…also at the second contact");
    }

    [TestMethod]
    public void ah_an_empty_list_does_not_end_the_round()
    {
        var m = new Model(); var h = new AvatarHeal(m);
        h.restored();
        Assert.AreEqual("", pass(h, m) + pass(h, m), "no contacts yet");
        Assert.AreEqual(AvatarHeal.Start, m.load(AvatarHeal.MarkKey), "it stays due");
        m.List.Add(c("A"));
        Assert.AreEqual("ask A", pass(h, m), "the list was read at a later start");
    }

    [TestMethod]
    public void ah_no_own_picture()
    {
        var m = model("A", "B"); m.Own = false; var h = new AvatarHeal(m);
        h.restored();
        Assert.AreEqual("ask A ask B", all(h, m), "nothing of the user is sent");
        Assert.AreEqual("", m.load(AvatarHeal.OwnKey), "and nothing waits");
        m.Own = true; m.Marks.Clear(); h.restored();
        pass(h, m); h.answered("A"); pass(h, m); m.Own = false;
        Assert.AreEqual("", pass(h, m) + pass(h, m), "a picture that was removed in the meantime");
    }

    [TestMethod]
    public void ah_a_picture_that_is_there_is_asked_for_again_only_by_the_round()
    {
        var m = model("A"); m.Pictures.Add("A"); var h = new AvatarHeal(m);
        h.chatOpened(m.List[0]);
        Assert.AreEqual("", m.take(), "an open chat with a picture");
        h.restored();
        Assert.AreEqual("ask A", pass(h, m), "after a restore the picture can be an old one");
    }

    [TestMethod]
    public void ah_one_question_a_day()
    {
        var m = model("A", "B"); var h = new AvatarHeal(m); HealContact a = m.List[0], b = m.List[1];
        h.chatOpened(a); h.chatOpened(a);
        Assert.AreEqual("ask A", m.take(), "one time");
        h.answered("A"); h.chatOpened(a);
        Assert.AreEqual("", m.take(), "an empty answer does not start a new question");
        h.chatOpened(b);
        Assert.AreEqual("ask B", m.take(), "each contact has his own day");
        m.Now += AvatarHeal.AskAgainSeconds - 1;
        h.chatOpened(a); new AvatarHeal(m).chatOpened(a);
        Assert.AreEqual("", m.take(), "23:59:59 later, also after a new start");
        m.Now += 1;
        h.chatOpened(a);
        Assert.AreEqual("ask A", m.take(), "24 hours later");
        Assert.AreEqual("A " + m.Now, m.load(AvatarHeal.AskedKey), "who was asked longer ago does not stay in the store");
        m.Now -= 100;
        h.chatOpened(a); h.chatOpened(a);
        Assert.AreEqual("ask A", m.take(), "a clock that was set back: one time more, not each time");
        foreach (string bad in new[] { "A", "A x", " 5", "A -5", ",,", "A 1 2" })
        {
            m.Marks[AvatarHeal.AskedKey] = bad;
            h.chatOpened(a);
            Assert.AreEqual("ask A", m.take(), "a broken value [" + bad + "]");
        }
    }

    [TestMethod]
    public void ah_the_round_and_the_chat_ask_together_one_time()
    {
        var m = model("A", "B"); var h = new AvatarHeal(m);
        h.chatOpened(m.List[0]);
        Assert.AreEqual("ask A", m.take(), "before the restore");
        h.restored();
        h.chatOpened(m.List[1]);
        Assert.AreEqual("ask B", m.take(), "B is opened before the round comes to him");
        h.answered("B");
        Assert.AreEqual("ask A", pass(h, m), "a question from before the restore does not count");
        Assert.AreEqual("", pass(h, m), "B was asked already");
        Assert.AreEqual("own B", pass(h, m), "and gets the own picture like the others");
        h.chatOpened(m.List[0]); h.chatOpened(m.List[1]);
        Assert.AreEqual("", m.take(), "not again today");
    }

    [TestMethod]
    public void ah_a_round_that_takes_longer_than_a_day_asks_each_contact_one_time()
    {
        var m = model("A", "B"); var h = new AvatarHeal(m);
        h.restored();
        h.chatOpened(m.List[1]); h.answered("B");
        Assert.AreEqual("ask B ask A", m.take() + " " + pass(h, m), "B by his chat, A by the round");
        m.Now += 2 * AvatarHeal.AskAgainSeconds;
        h.chatOpened(m.List[1]); h = new AvatarHeal(m);
        Assert.AreEqual("", m.take() + pass(h, m), "B is not asked again");
        Assert.AreEqual("own B", pass(h, m), "and his answer still counts");
        h.chatOpened(m.List[1]);
        Assert.AreEqual("ask B", m.take(), "after the round each day counts for itself");
    }

    [TestMethod]
    public void ah_another_account_begins()
    {
        var m = model("A"); var h = new AvatarHeal(m);
        h.restored(); pass(h, m); h.answered("A");
        h.clear();
        Assert.AreEqual(0, m.Marks.Count, "a new account, or a wallet file: nothing of the older one is left");
        Assert.AreEqual("", pass(h, m) + pass(h, m), "and nothing goes out");
    }

    [TestMethod]
    public void ah_two_at_one_time_ask_one_time()
    {
        var m = model("A"); m.SlowMs = 5; var h = new AvatarHeal(m);
        var both = Enumerable.Range(0, 4).Select(_ => new Thread(() => h.chatOpened(m.List[0]))).ToList();
        both.ForEach(t => t.Start()); both.ForEach(t => t.Join());
        Assert.AreEqual("ask A", m.take(), "the look and the note are one step");
    }

    [TestMethod]
    public void ah_a_contact_who_is_gone()
    {
        var m = model("A", "AB"); var h = new AvatarHeal(m);
        h.restored(); pass(h, m); pass(h, m);
        h.forget("A"); h.forget("Z");
        Assert.AreEqual("AB " + m.Now + "|AB 0", m.load(AvatarHeal.AskedKey) + "|" + m.load(AvatarHeal.OwnKey), "only his rows");
    }

    [TestMethod]
    public void ah_the_switch_and_its_row()
    {
        string[] keys = { "devMode", AvatarHealFlags.OnKey };
        try
        {
            foreach (var (dev, stored, on) in new[] { (false, 0, true), (true, 0, false), (true, 1, true), (false, 1, true) })
            {
                Preferences.Default.Set("devMode", dev); Preferences.Default.Set(AvatarHealFlags.OnKey, stored);
                AvatarHealFlags.read();
                Assert.AreEqual(on, AvatarHealFlags.On, "dev " + dev + " stored " + stored);
                lock (Logging.lines) Assert.AreEqual("[FLAGS] avatarheal on=" + (on ? "1" : "0"), Logging.lines[Logging.lines.Count - 1], "its line");
            }
            var m = model("A"); var h = new AvatarHeal(m);
            h.restored();
            Preferences.Default.Set("devMode", true); Preferences.Default.Set(AvatarHealFlags.OnKey, 0);
            AvatarHealFlags.read();
            string mark = m.load(AvatarHeal.MarkKey);
            m.Marks[AvatarHeal.OwnKey] = "A 0"; h.answered("A");
            Assert.AreEqual("A 0", m.load(AvatarHeal.OwnKey), "OFF: an answer changes nothing");
            m.Marks[AvatarHeal.OwnKey] = "A 1"; h.chatOpened(m.List[0]);
            Assert.AreEqual("", pass(h, m) + pass(h, m), "OFF: nothing goes out, also with a mark");
            Assert.AreEqual(mark, m.load(AvatarHeal.MarkKey), "…and the mark stays");
            h.restored();
            Assert.AreEqual(0, m.Marks.Count, "OFF: a restore leaves no mark, and takes the old ones away");
            Assert.AreEqual("avatarheal:flagAvatarHeal", string.Join(":", SwitchRowRules.Rows.Last().Name, SwitchRowRules.Rows.Last().Key), "the last row of the Developer page");
        }
        finally { foreach (string k in keys) Preferences.Default.Remove(k); AvatarHealFlags.read(); }
        Assert.IsTrue(AvatarHealFlags.On, "without a stored value: ON");
    }
}
