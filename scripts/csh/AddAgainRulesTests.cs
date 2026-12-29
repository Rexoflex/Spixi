// "Add again" on the already-in-your-contacts card (renewkeys) — AddAgainRules of Spixi/Utils/AddAgainRules.cs, EXECUTED: the state
// table of the contract (which stored contact is offered the button, row by row, and exactly two start states of the whole grid),
// the offer word, the refusals of tryStart (each calls nothing), the driver over a fake IAddAgainEffects: nothing is removed or
// sent before a native yes (run, answer and log stay unseen while the confirmation is open); a no, a throwing or faulted or
// cancelled confirmation answers Unlatch once and never runs; a yes runs ONCE with the same entry and the address, writes the one
// log line and answers Sent; a refused remove answers Group with the group text; a state that moved while the dialog was open
// (another entry, none, a row that is not offered now, a lookup that throws) runs nothing and logs `moved`; a run that throws
// logs `failed`; the static busy latch (a second request while one is open is handled and answered Unlatch, never confirmed or
// run; two fast yes run once per confirmation; eight threads at once open one confirmation); the dialog name (the nick, else the
// short address; control and bidi characters dropped; capped at 48); the texts (the name reaches only a {0} argument; a stray
// brace falls back to "text name"); the four fixed log lines; the switch rule and its [FLAGS] line; the ninth Developer row.
// EVERY test leaves the latch free (the confirmation is completed in a finally; the wrapper then asserts isBusy == false).
// NOT shown: SAddAgain.cs (the real effects: FriendList, SConfirm, ContactNewPage.addContactCore, the page answers) is MAUI- and
// Core-bound and not compiled here; scripts/pins-renewkeys/b-cs.mjs holds its text (source-text limits in its head) and the
// card in the two built shells runs in scripts/pins-renewkeys/a-card.mjs.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class AddAgainRulesTests
{
    private const string ADDR = "4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUw";
    private const string SHORT = "4JsLSm…tPmPUw";   // 6 + "..." + 6 (the ellipsis character)

    /** One stored contact as the rule reads it; the defaults are an approved normal contact named Bob. Core's values: FriendType
     *  Normal 0 / Temporary 1 / Payment 2 / Group 3; FriendState RequestSent 0 / RequestReceived 1 / Approved 2 / Ignored 3 / Unknown 4. */
    private static AddAgainContact C(object entry, string? nick = "Bob", int type = 0, bool bot = false, bool approved = true, int state = 2, bool pending = false, string address = ADDR)
        => new AddAgainContact(entry, type, bot, approved, state, pending, nick, address);

    private sealed class Fx : IAddAgainEffects
    {
        public readonly Dictionary<string, AddAgainContact?> store = new Dictionary<string, AddAgainContact?>();
        public readonly List<string> order = new List<string>(), findArgs = new List<string>(), logs = new List<string>(), ranAddress = new List<string>();
        public readonly List<TaskCompletionSource<bool>> gates = new List<TaskCompletionSource<bool>>();
        public readonly List<(string title, string text, string ok)> asked = new List<(string, string, string)>();
        public readonly List<object> ran = new List<object>();
        public readonly List<(AddAgainRules.Answer a, string m)> answers = new List<(AddAgainRules.Answer, string)>();
        public readonly Dictionary<string, string?> sl = new Dictionary<string, string?>
        {
            { "contact-new-addagain-title", "Add {0} again?" },
            { "contact-new-addagain-text", "The chat with {0} is deleted, then a new request goes out." },
            { "contact-new-addagain-ok", "Add again" },
            { "contact-new-addagain-group", "{0} is in a group." },
            { "contact-new-addagain-failed", "{0} could not be added again." },
        };
        public bool findThrows, runThrows, answerThrows, logThrows;
        public Action? duringRun;   // called inside run, before it answers
        public string confirmMode = "wait";   // wait | throw | fault | cancel
        public AddAgainRules.RunResult result = AddAgainRules.RunResult.Sent;

        public AddAgainContact? find(string address)
        {
            order.Add("find"); findArgs.Add(address);
            if (findThrows) throw new InvalidOperationException("find");
            return store.TryGetValue(address, out var c) ? c : null;
        }

        public Task<bool> confirm(string title, string text, string ok)
        {
            order.Add("confirm"); asked.Add((title, text, ok));
            if (confirmMode == "throw") throw new InvalidOperationException("confirm");
            var g = new TaskCompletionSource<bool>();
            lock (gates) { gates.Add(g); }
            if (confirmMode == "fault") g.SetException(new InvalidOperationException("confirm"));
            else if (confirmMode == "cancel") g.SetCanceled();
            return g.Task;
        }

        public AddAgainRules.RunResult run(object entry, string address)
        {
            order.Add("run"); ran.Add(entry); ranAddress.Add(address);
            duringRun?.Invoke();
            if (runThrows) throw new InvalidOperationException("run");
            return result;
        }

        public void answer(AddAgainRules.Answer a, string message)
        {
            order.Add("answer:" + a); answers.Add((a, message));
            if (answerThrows) throw new InvalidOperationException("answer");
        }

        public string? text(string key) => sl.TryGetValue(key, out var v) ? v : null;

        public void log(string line) { order.Add("log:" + line); logs.Add(line); if (logThrows) throw new InvalidOperationException("log"); }

        public string seq() => string.Join(",", order);
    }

    private static readonly List<Fx> live = new List<Fx>();

    private static Fx F(params (string addr, AddAgainContact? c)[] rows)
    {
        var fx = new Fx();
        foreach (var (addr, c) in rows) fx.store[addr] = c;
        lock (live) { live.Add(fx); }
        return fx;
    }

    private static void Wait()
    {
        var sw = Stopwatch.StartNew();
        while (AddAgainRules.isBusy && sw.ElapsedMilliseconds < 5000) Thread.Sleep(1);
    }

    /** Frees the static latch whatever a test did: every open confirmation is completed with "no". */
    private static void Free()
    {
        Fx[] all;
        lock (live) { all = live.ToArray(); live.Clear(); }
        foreach (var fx in all)
        {
            TaskCompletionSource<bool>[] open;
            lock (fx.gates) { open = fx.gates.ToArray(); }
            foreach (var g in open) g.TrySetResult(false);
        }
        Wait();
    }

    private static void Guard(Action body)
    {
        try { body(); }
        finally { Free(); }
        Assert.IsFalse(AddAgainRules.isBusy, "the latch is free after the test");
    }

    private static void Answer(Fx fx, bool yes, int which = 0)
    {
        Assert.IsTrue(fx.gates.Count > which, "a confirmation is open (gate " + which + ")");
        fx.gates[which].TrySetResult(yes);
        Wait();
        Assert.IsFalse(AddAgainRules.isBusy, "the latch is free after the answer");
    }

    /** One request from a page: by default a NEW page whose last answer offered the button for `address` (noteOffer), the way the host's
     *  answerCheckAddress does it; offer: false = the page never showed the button. */
    private static bool Start(Fx fx, string address = ADDR, bool on = true, bool already = true, object? page = null, bool offer = true)
    {
        object p = page ?? new object();
        if (offer) AddAgainRules.noteOffer(p, address);
        return AddAgainRules.tryStart(on, already, p, address, fx);
    }

    // ───────────── the state table of § 1b ─────────────

    [TestMethod]
    public void mayOffer_state_table_rows()
    {
        object e = new object();
        Assert.IsTrue(AddAgainRules.mayOffer(true, C(e)), "an approved normal contact (state Approved) is offered");
        Assert.IsTrue(AddAgainRules.mayOffer(true, C(e, state: 0)), "a normal contact whose request is sent and not answered (RequestSent, approved) is offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, state: 1)), "a request we RECEIVED (RequestReceived) is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, approved: false, state: 2)), "approved == false is not offered, whatever the state");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, approved: false, state: 0)), "RequestSent with approved == false is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, approved: false, state: 1)), "RequestReceived with approved == false is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, state: 3)), "a request we ignored (Ignored 3) is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, state: 4)), "a state Core cannot name (Unknown 4) is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, state: 5)) || AddAgainRules.mayOffer(true, C(e, state: -1)) || AddAgainRules.mayOffer(true, C(e, state: 99)), "a state outside the enum fails closed");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, bot: true)), "a bot is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, bot: true, state: 0)), "a bot in state RequestSent is not offered either");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, type: 3)), "a group row (type Group 3) is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, type: 1)), "type Temporary (1) is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, type: 2)), "type Payment (2) is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, type: 4)) || AddAgainRules.mayOffer(true, C(e, type: -1)), "a type outside the enum fails closed");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, pending: true)), "a contact with pendingDeletion is not offered (today's path removes and re-adds it)");
        Assert.IsFalse(AddAgainRules.mayOffer(true, C(e, state: 0, pending: true)), "pendingDeletion with RequestSent is not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(false, C(e)), "switch OFF: nothing is offered");
        Assert.IsFalse(AddAgainRules.mayOffer(false, C(e, state: 0)), "switch OFF: not RequestSent either");
        Assert.IsFalse(AddAgainRules.mayOffer(true, null), "no contact: not offered");
        Assert.IsFalse(AddAgainRules.mayOffer(false, null), "no contact, switch OFF: not offered");
    }

    [TestMethod]
    public void exactly_two_start_states_of_the_whole_grid_are_offered()
    {
        object e = new object();
        var offered = new List<string>();
        int cells = 0;
        foreach (int type in new[] { -1, 0, 1, 2, 3, 4 })
            foreach (bool bot in new[] { false, true })
                foreach (bool approved in new[] { false, true })
                    foreach (int state in new[] { -1, 0, 1, 2, 3, 4, 5 })
                        foreach (bool pending in new[] { false, true })
                        {
                            cells++;
                            if (AddAgainRules.mayOffer(true, C(e, type: type, bot: bot, approved: approved, state: state, pending: pending)))
                                offered.Add("type=" + type + " bot=" + bot + " approved=" + approved + " state=" + state + " pending=" + pending);
                            Assert.IsFalse(AddAgainRules.mayOffer(false, C(e, type: type, bot: bot, approved: approved, state: state, pending: pending)), "switch OFF offers nothing");
                        }
        Assert.AreEqual(336, cells, "the grid is 6 types x 2 bot x 2 approved x 7 states x 2 pending");
        offered.Sort(StringComparer.Ordinal);
        Assert.AreEqual("type=0 bot=False approved=True state=0 pending=False|type=0 bot=False approved=True state=2 pending=False", string.Join("|", offered),
            "only a normal, not-bot, approved, not-pending contact in state RequestSent or Approved");
    }

    [TestMethod]
    public void offerWord_follows_mayOffer()
    {
        object e = new object();
        Assert.AreEqual("addagain", AddAgainRules.OfferWord, "the offer word is exactly addagain");
        Assert.AreEqual("addagain", AddAgainRules.offerWord(true, C(e)), "approved normal \u2192 the word");
        Assert.AreEqual("addagain", AddAgainRules.offerWord(true, C(e, state: 0)), "RequestSent \u2192 the word");
        Assert.AreEqual("", AddAgainRules.offerWord(true, C(e, state: 1)), "RequestReceived \u2192 empty");
        Assert.AreEqual("", AddAgainRules.offerWord(true, C(e, bot: true)), "bot \u2192 empty");
        Assert.AreEqual("", AddAgainRules.offerWord(true, C(e, type: 3)), "group \u2192 empty");
        Assert.AreEqual("", AddAgainRules.offerWord(true, C(e, pending: true)), "pendingDeletion \u2192 empty");
        Assert.AreEqual("", AddAgainRules.offerWord(false, C(e)), "switch OFF \u2192 empty");
        Assert.AreEqual("", AddAgainRules.offerWord(true, null), "null \u2192 empty");
    }

    [TestMethod]
    public void constants_follow_cores_numbers()
    {
        Assert.AreEqual(0, AddAgainRules.TypeNormal, "FriendType.Normal = 0 (Ixian-Core Friend.cs)");
        Assert.AreEqual(0, AddAgainRules.StateRequestSent, "FriendState.RequestSent = 0");
        Assert.AreEqual(2, AddAgainRules.StateApproved, "FriendState.Approved = 2");
        Assert.AreEqual(4, Enum.GetValues(typeof(AddAgainRules.RunResult)).Length, "four run results");
        Assert.AreEqual(4, Enum.GetValues(typeof(AddAgainRules.Answer)).Length, "four answers (Unlatch, Group, Sent, Failed)");
    }

    // ───────────── tryStart refusals: false, and nothing is called ─────────────

    [TestMethod]
    public void tryStart_refusals_return_false_and_call_nothing()
    {
        Guard(() =>
        {
            object e = new object();
            var off = F((ADDR, C(e)));
            Assert.IsFalse(Start(off, on: false), "switch OFF \u2192 false");
            Assert.AreEqual("", off.seq(), "switch OFF: not even the lookup");
            var other = F((ADDR, C(e)));
            Assert.IsFalse(Start(other, already: false), "an outcome that is not AlreadyContact \u2192 false");
            Assert.AreEqual("", other.seq(), "another outcome: nothing called");
            var nul = F((ADDR, C(e)));
            object pg = new object();
            AddAgainRules.noteOffer(pg, ADDR);
            Assert.IsFalse(AddAgainRules.tryStart(true, true, pg, null, nul), "a null address \u2192 false");
            Assert.IsFalse(AddAgainRules.tryStart(true, true, pg, "", nul), "an empty address \u2192 false");
            Assert.AreEqual("", nul.seq(), "null / empty address: nothing called");
            var none = F();
            Assert.IsFalse(Start(none), "no stored contact \u2192 false");
            Assert.AreEqual("find", none.seq(), "no stored contact: only the lookup");
            var boom = F((ADDR, C(e)));
            boom.findThrows = true;
            Assert.IsFalse(Start(boom), "a lookup that throws \u2192 false (the host gives today's answer)");
            Assert.AreEqual("find", boom.seq(), "a throwing lookup: nothing else");
            var rows = new[] { C(e, state: 1), C(e, approved: false), C(e, state: 3), C(e, state: 4), C(e, bot: true), C(e, type: 3), C(e, type: 1), C(e, type: 2), C(e, pending: true) };
            foreach (var c in rows)
            {
                var fx = F((ADDR, c));
                Assert.IsFalse(Start(fx), "a row that is not offered \u2192 false");
                Assert.AreEqual("find", fx.seq(), "a row that is not offered: only the lookup");
                Assert.IsTrue(fx.gates.Count == 0 && fx.ran.Count == 0 && fx.answers.Count == 0 && fx.logs.Count == 0, "no confirmation, run, answer or log");
            }
            Assert.IsFalse(AddAgainRules.isBusy, "a refusal never takes the latch");
        });
    }

    // ───────────── nothing is removed or sent before a native yes ─────────────

    [TestMethod]
    public void nothing_runs_or_answers_before_a_native_yes()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e)));
            Assert.IsTrue(Start(fx), "the request is handled here");
            Assert.IsTrue(AddAgainRules.isBusy, "the latch is held while the confirmation is open");
            Assert.AreEqual("find,confirm", fx.seq(), "one lookup, then the confirmation");
            Assert.AreEqual(1, fx.asked.Count, "ONE confirmation");
            Assert.AreEqual("Add Bob again?", fx.asked[0].title, "the title holds the stored name");
            Assert.AreEqual("The chat with Bob is deleted, then a new request goes out.", fx.asked[0].text, "the text holds the stored name");
            Assert.AreEqual("Add again", fx.asked[0].ok, "the OK label");
            Thread.Sleep(30);
            Assert.IsTrue(fx.ran.Count == 0 && fx.answers.Count == 0 && fx.logs.Count == 0, "nothing run, answered or logged while the dialog is open");
            Assert.AreEqual("find,confirm", fx.seq(), "still only the lookup and the confirmation");
            Answer(fx, true);
            Assert.AreEqual(1, fx.ran.Count, "the run comes only after the yes");
        });
    }

    [TestMethod]
    public void a_no_answers_unlatch_once_and_runs_nothing()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e)));
            Assert.IsTrue(Start(fx));
            Answer(fx, false);
            Assert.AreEqual("find,confirm,answer:Unlatch", fx.seq(), "a no: Unlatch, no second lookup, no run, no log");
            Assert.AreEqual(1, fx.answers.Count, "ONE answer");
            Assert.AreEqual("", fx.answers[0].m, "the Unlatch carries no message (the card shows no error line)");
            Assert.IsTrue(fx.ran.Count == 0 && fx.logs.Count == 0, "no run, no log");
        });
    }

    [TestMethod]
    public void a_confirmation_that_throws_faults_or_is_cancelled_unlatches_without_a_run()
    {
        Guard(() =>
        {
            object e = new object();
            foreach (string mode in new[] { "throw", "fault", "cancel" })
            {
                var fx = F((ADDR, C(e)));
                fx.confirmMode = mode;
                Assert.IsTrue(Start(fx), mode + ": the request is handled here");
                Wait();
                Assert.AreEqual("find,confirm,answer:Unlatch", fx.seq(), mode + ": Unlatch, no run, no log");
                Assert.AreEqual("", fx.answers[0].m, mode + ": no message");
                Assert.IsFalse(AddAgainRules.isBusy, mode + ": the latch is free");
            }
        });
    }

    // ───────────── a yes ─────────────

    [TestMethod]
    public void a_yes_runs_once_with_the_same_entry_logs_one_line_and_answers_sent()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e)));
            Assert.IsTrue(Start(fx));
            Answer(fx, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] sent,answer:Sent", fx.seq(), "the order: lookup, confirmation, lookup again, run, the log line, the answer");
            Assert.AreEqual(1, fx.ran.Count, "run ONCE");
            Assert.IsTrue(ReferenceEquals(fx.ran[0], e), "run gets the same stored entry the user confirmed");
            Assert.AreEqual(ADDR, fx.ranAddress[0], "run gets the address of the request");
            Assert.AreEqual(ADDR + "|" + ADDR, string.Join("|", fx.findArgs), "both lookups ask for the address of the request");
            Assert.AreEqual(1, fx.logs.Count, "ONE log line");
            Assert.AreEqual("[ADDAGAIN] sent", fx.logs[0], "the fixed line");
            Assert.AreEqual(AddAgainRules.Answer.Sent, fx.answers[0].a, "answer Sent");
            Assert.AreEqual("", fx.answers[0].m, "no message");
        });
    }

    [TestMethod]
    public void a_request_that_is_still_RequestSent_runs_too()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e, state: 0)));
            Assert.IsTrue(Start(fx));
            Answer(fx, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] sent,answer:Sent", fx.seq(), "the unanswered request is removed and added again");
        });
    }

    [TestMethod]
    public void a_refused_remove_answers_group_with_the_group_text_and_names_the_contact()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e)));
            fx.result = AddAgainRules.RunResult.Refused;
            Assert.IsTrue(Start(fx));
            Answer(fx, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] group,answer:Group", fx.seq(), "run, the group line, the Group answer");
            Assert.AreEqual(1, fx.ran.Count, "run once");
            Assert.AreEqual("Bob is in a group.", fx.answers[0].m, "the group text holds the name");
            var nameless = F((ADDR, C(e, nick: null)));
            nameless.result = AddAgainRules.RunResult.Refused;
            Assert.IsTrue(Start(nameless));
            Answer(nameless, true);
            Assert.AreEqual(SHORT + " is in a group.", nameless.answers[0].m, "no stored name: the short address");
            var hostile = F((ADDR, C(e, nick: "{1} $& a}b")));
            hostile.result = AddAgainRules.RunResult.Refused;
            Assert.IsTrue(Start(hostile));
            Answer(hostile, true);
            Assert.AreEqual("{1} $& a}b is in a group.", hostile.answers[0].m, "a name with braces and $ stays literal in the group text");
        });
    }

    [TestMethod]
    public void a_state_that_moved_while_the_dialog_was_open_runs_nothing()
    {
        Guard(() =>
        {
            object e = new object(), other = new object();
            string[] names = { "another entry", "no entry", "RequestReceived now", "pendingDeletion now", "a bot now", "a lookup that throws" };
            for (int i = 0; i < names.Length; i++)
            {
                var fx = F((ADDR, C(e)));
                Assert.IsTrue(Start(fx), names[i] + ": handled");
                switch (i)
                {
                    case 0: fx.store[ADDR] = C(other); break;
                    case 1: fx.store.Remove(ADDR); break;
                    case 2: fx.store[ADDR] = C(e, state: 1); break;
                    case 3: fx.store[ADDR] = C(e, pending: true); break;
                    case 4: fx.store[ADDR] = C(e, bot: true); break;
                    default: fx.findThrows = true; break;
                }
                Answer(fx, true);
                Assert.AreEqual("find,confirm,find,log:[ADDAGAIN] moved,answer:Unlatch", fx.seq(), names[i] + ": no run, the moved line, Unlatch");
                Assert.AreEqual(0, fx.ran.Count, names[i] + ": run never called");
                Assert.AreEqual("", fx.answers[0].m, names[i] + ": no message");
            }
        });
    }

    [TestMethod]
    public void a_run_result_of_moved_unlatches_and_a_failed_or_throwing_run_answers_failed()
    {
        Guard(() =>
        {
            object e = new object();
            var moved = F((ADDR, C(e)));
            moved.result = AddAgainRules.RunResult.Moved;
            Assert.IsTrue(Start(moved));
            Answer(moved, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] moved,answer:Unlatch", moved.seq(), "run answered Moved: the moved line, Unlatch");
            var failed = F((ADDR, C(e)));
            failed.runThrows = true;
            Assert.IsTrue(Start(failed));
            Answer(failed, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] failed,answer:Failed", failed.seq(), "run threw: the failed line, the Failed answer (never a quiet Unlatch)");
            Assert.AreEqual("Bob could not be added again.", failed.answers[0].m, "the Failed answer carries the failed text with the name");
            Assert.AreEqual(1, failed.ran.Count, "run was called once, not retried");
            var asFailed = F((ADDR, C(e)));
            asFailed.result = AddAgainRules.RunResult.Failed;
            Assert.IsTrue(Start(asFailed));
            Answer(asFailed, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] failed,answer:Failed", asFailed.seq(), "run answered Failed: the same");
            Assert.AreEqual("Bob could not be added again.", asFailed.answers[0].m, "the failed text holds the name");
        });
    }

    [TestMethod]
    public void an_answer_that_throws_still_frees_the_latch()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e)));
            fx.answerThrows = true;
            Assert.IsTrue(Start(fx));
            Answer(fx, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] sent,answer:Sent,answer:Unlatch", fx.seq(), "the Sent answer threw: one Unlatch is tried; run was not repeated");
            Assert.AreEqual(1, fx.ran.Count, "run once");
            var no = F((ADDR, C(e)));
            no.answerThrows = true;
            Assert.IsTrue(Start(no));
            Answer(no, false);
            Assert.AreEqual("find,confirm,answer:Unlatch,answer:Unlatch", no.seq(), "a throwing Unlatch after a no is tried a second time and swallowed");
            Assert.IsFalse(AddAgainRules.isBusy, "free");
        });
    }

    // ───────────── the busy latch ─────────────

    [TestMethod]
    public void isBusy_is_true_while_open_and_false_after_every_way_out()
    {
        Guard(() =>
        {
            object e = new object();
            Assert.IsFalse(AddAgainRules.isBusy, "free at the start");
            var yes = F((ADDR, C(e)));
            Assert.IsTrue(Start(yes));
            Assert.IsTrue(AddAgainRules.isBusy, "busy while the confirmation is open");
            Answer(yes, true);
            Assert.IsFalse(AddAgainRules.isBusy, "free after a yes");
            var no = F((ADDR, C(e)));
            Assert.IsTrue(Start(no));
            Assert.IsTrue(AddAgainRules.isBusy, "busy again");
            Answer(no, false);
            Assert.IsFalse(AddAgainRules.isBusy, "free after a no");
            var boom = F((ADDR, C(e)));
            boom.runThrows = true;
            Assert.IsTrue(Start(boom));
            Answer(boom, true);
            Assert.IsFalse(AddAgainRules.isBusy, "free after a run that threw");
        });
    }

    [TestMethod]
    public void a_second_request_while_one_is_open_is_unlatched_and_never_confirmed_or_run()
    {
        Guard(() =>
        {
            object e = new object();
            var first = F((ADDR, C(e)));
            var second = F((ADDR, C(e)));
            var third = F((ADDR, C(e)));
            Assert.IsTrue(Start(first), "the first request is handled");
            Assert.IsTrue(Start(second), "the second request while the first is open is ALSO handled (true)");
            Assert.AreEqual("find,answer:Unlatch", second.seq(), "the second host gets Unlatch, after its lookup only");
            Assert.AreEqual("", second.answers[0].m, "the Unlatch carries no message");
            Assert.IsTrue(second.gates.Count == 0 && second.asked.Count == 0, "the second fx never asks a confirmation");
            Assert.IsTrue(second.ran.Count == 0 && second.logs.Count == 0, "the second fx never runs or logs");
            Assert.IsTrue(AddAgainRules.isBusy, "the first is still open");
            Assert.AreEqual("find,confirm", first.seq(), "the first is untouched by the second");
            var notOffered = F((ADDR, C(e, bot: true)));
            Assert.IsFalse(Start(notOffered), "a request for a row that is not offered, while one is open, is not ours (false)");
            Assert.AreEqual("find", notOffered.seq(), "and answers nothing");
            var switchOff = F((ADDR, C(e)));
            Assert.IsFalse(Start(switchOff, on: false), "switch OFF while one is open \u2192 false");
            Assert.AreEqual("", switchOff.seq(), "and calls nothing");
            Answer(first, true);
            Assert.AreEqual("find,confirm,find,run,log:[ADDAGAIN] sent,answer:Sent", first.seq(), "the first completes normally");
            Assert.AreEqual(1, first.ran.Count, "the first runs once");
            Assert.AreEqual(0, second.ran.Count, "the second never ran");
            Assert.IsTrue(Start(third), "after the first is done a new request starts");
            Assert.AreEqual(1, third.gates.Count, "its confirmation opens");
            Answer(third, false);
            Assert.AreEqual("find,confirm,answer:Unlatch", third.seq(), "and a no unlatches it");
        });
    }

    [TestMethod]
    public void a_second_request_whose_answer_throws_does_not_throw()
    {
        Guard(() =>
        {
            object e = new object();
            var first = F((ADDR, C(e)));
            var second = F((ADDR, C(e)));
            second.answerThrows = true;
            Assert.IsTrue(Start(first));
            Assert.IsTrue(Start(second), "tryStart swallows a throwing answer");
            Assert.AreEqual("find,answer:Unlatch", second.seq(), "one answer was tried");
            Answer(first, true);
            Assert.AreEqual(1, first.ran.Count, "the first is not affected");
        });
    }

    [TestMethod]
    public void fast_yes_runs_once_per_completed_confirmation_and_never_twice_for_one()
    {
        Guard(() =>
        {
            object e = new object();
            var a = F((ADDR, C(e)));
            var b = F((ADDR, C(e)));
            Assert.IsTrue(Start(a));
            Answer(a, true);
            Assert.AreEqual(1, a.ran.Count, "the first yes: one run");
            Assert.IsFalse(a.gates[0].TrySetResult(true), "the same confirmation cannot complete twice");
            Wait();
            Assert.AreEqual(1, a.ran.Count, "a second yes of the same confirmation: no second run");
            Assert.IsTrue(Start(b));
            Answer(b, true);
            Assert.AreEqual(1, b.ran.Count, "a second request after the first finished: its own one run");
            Assert.AreEqual(1, a.ran.Count, "and the first fx did not run again");
            var reuse = F((ADDR, C(e)));
            for (int round = 1; round <= 5; round++)
            {
                Assert.IsTrue(Start(reuse), "round " + round + ": started");
                Answer(reuse, true, round - 1);
                Assert.AreEqual(round, reuse.ran.Count, "round " + round + ": runs == completed confirmations");
                Assert.AreEqual(round, reuse.asked.Count, "round " + round + ": one confirmation per request");
            }
        });
    }

    [TestMethod]
    public void eight_requests_at_once_open_exactly_one_confirmation()
    {
        Guard(() =>
        {
            const int N = 8;
            object e = new object();
            var fxs = new Fx[N];
            for (int i = 0; i < N; i++) fxs[i] = F((ADDR, C(e)));
            var go = new ManualResetEventSlim(false);
            var rets = new bool[N];
            var pages = new object[N];
            for (int i = 0; i < N; i++) pages[i] = new object();
            var threads = new Thread[N];
            for (int i = 0; i < N; i++)
            {
                int k = i;
                threads[i] = new Thread(() => { go.Wait(); AddAgainRules.noteOffer(pages[k], ADDR); rets[k] = AddAgainRules.tryStart(true, true, pages[k], ADDR, fxs[k]); });
                threads[i].Start();
            }
            go.Set();
            foreach (var t in threads) Assert.IsTrue(t.Join(5000), "a thread finished");
            Assert.IsTrue(rets.All(r => r), "every request is handled here");
            var winners = fxs.Where(f => f.gates.Count == 1).ToArray();
            Assert.AreEqual(1, winners.Length, "exactly one confirmation opened");
            Assert.AreEqual(N - 1, fxs.Count(f => f.gates.Count == 0 && f.answers.Count == 1 && f.answers[0].a == AddAgainRules.Answer.Unlatch && f.ran.Count == 0), "the others were answered Unlatch and never confirmed or run");
            Answer(winners[0], true);
            Assert.AreEqual(1, fxs.Sum(f => f.ran.Count), "one run in all");
        });
    }

    // ───────────── the texts ─────────────

    [TestMethod]
    public void dialogName_nick_else_short_address()
    {
        Assert.AreEqual("Bob", AddAgainRules.dialogName("Bob", ADDR), "the nick");
        Assert.AreEqual("Bob", AddAgainRules.dialogName("  Bob  ", ADDR), "trimmed");
        Assert.AreEqual(SHORT, AddAgainRules.dialogName("", ADDR), "empty \u2192 the short address");
        Assert.AreEqual(SHORT, AddAgainRules.dialogName(null, ADDR), "null \u2192 the short address");
        Assert.AreEqual(SHORT, AddAgainRules.dialogName("   ", ADDR), "blank \u2192 the short address");
        Assert.AreEqual(SHORT, AddAgainRules.dialogName(ADDR, ADDR), "the nick equal to the address \u2192 the short address");
        Assert.AreEqual(SHORT, AddAgainRules.dialogName(" " + ADDR + " ", ADDR), "the nick equal to the address after the trim \u2192 the short address");
        Assert.AreEqual(SHORT, AddAgainRules.dialogName("\u0001\u0002", ADDR), "a nick of only control characters \u2192 the short address");
        Assert.AreEqual("", AddAgainRules.dialogName(null, null), "nothing at all \u2192 empty, no throw");
    }

    [TestMethod]
    public void shortAddress_is_six_dots_six_and_short_ones_are_unchanged()
    {
        Assert.AreEqual(SHORT, AddAgainRules.shortAddress(ADDR), "6 + ellipsis + 6");
        Assert.AreEqual("1234567890123", AddAgainRules.shortAddress("1234567890123"), "13 characters: unchanged");
        Assert.AreEqual("123456…901234", AddAgainRules.shortAddress("12345678901234"), "14 characters: cut");
        Assert.AreEqual("", AddAgainRules.shortAddress(""), "empty");
        Assert.AreEqual("", AddAgainRules.shortAddress(null), "null");
        Assert.AreEqual("abc", AddAgainRules.dialogName(null, "abc"), "a short address as the fallback of dialogName: unchanged");
        Assert.AreEqual("1234567890123", AddAgainRules.dialogName("", "1234567890123"), "a 13-character address: unchanged in the dialog");
    }

    [TestMethod]
    public void dialogName_drops_control_and_bidi_characters_and_caps_at_48()
    {
        Assert.AreEqual("Bob", AddAgainRules.dialogName("Bo\u0001b\n", ADDR), "control characters dropped");
        Assert.AreEqual("Bob", AddAgainRules.dialogName("\u202EBob\u202C", ADDR), "bidi override / pop dropped");
        Assert.AreEqual("Bob", AddAgainRules.dialogName("\u2066Bo\u2069b", ADDR), "bidi isolates dropped");
        Assert.AreEqual("Bob", AddAgainRules.dialogName("B\u200Eo\u200Fb", ADDR), "the left / right marks dropped");
        Assert.AreEqual("Bob", AddAgainRules.dialogName("Bo\u2028b", ADDR), "a line separator dropped");
        string sixty = new string('A', 60);
        string cut = AddAgainRules.dialogName(sixty, ADDR);
        Assert.AreEqual(48, cut.Length, "capped at 48 characters");
        Assert.AreEqual(new string('A', 47) + "…", cut, "47 characters and the ellipsis");
    }

    [TestMethod]
    public void confirmTexts_and_groupText_put_the_name_only_into_the_zero_argument()
    {
        var sl = new Dictionary<string, string?>
        {
            { "contact-new-addagain-title", "Add {0} again?" },
            { "contact-new-addagain-text", "Chat with {0}: deleted ({0})." },
            { "contact-new-addagain-ok", "Add again" },
            { "contact-new-addagain-group", "{0} is in a group." },
        };
        Func<string, string?> lookup = k => sl.TryGetValue(k, out var v) ? v : null;
        var plain = AddAgainRules.confirmTexts("Bob", lookup);
        Assert.AreEqual("Add Bob again?", plain.title, "title");
        Assert.AreEqual("Chat with Bob: deleted (Bob).", plain.text, "text, every {0}");
        Assert.AreEqual("Add again", plain.ok, "ok");
        Assert.AreEqual("Bob is in a group.", AddAgainRules.groupText("Bob", lookup), "group text");
        foreach (string hostile in new[] { "{0}", "{1}", "{{0}}", "$&", "$1", "a}b", "{name}", "%s", "{0:X}" })
        {
            var t = AddAgainRules.confirmTexts(hostile, lookup);
            Assert.AreEqual("Add " + hostile + " again?", t.title, "the name '" + hostile + "' stays literal in the title (no second format)");
            Assert.AreEqual("Chat with " + hostile + ": deleted (" + hostile + ").", t.text, "the name '" + hostile + "' stays literal in the text");
            Assert.AreEqual(hostile + " is in a group.", AddAgainRules.groupText(hostile, lookup), "the name '" + hostile + "' stays literal in the group text");
        }
        sl["contact-new-addagain-ok"] = "Add {0}";
        Assert.AreEqual("Add {0}", AddAgainRules.confirmTexts("Bob", lookup).ok, "the OK label is returned as it is (never formatted)");
    }

    [TestMethod]
    public void a_translation_with_a_stray_brace_falls_back_to_text_space_name()
    {
        var sl = new Dictionary<string, string?>
        {
            { "contact-new-addagain-title", "Add {0 again?" },
            { "contact-new-addagain-text", "} chat with {0}" },
            { "contact-new-addagain-ok", "OK" },
            { "contact-new-addagain-group", "{0 is in a group" },
        };
        Func<string, string?> lookup = k => sl.TryGetValue(k, out var v) ? v : null;
        var t = AddAgainRules.confirmTexts("Bob", lookup);
        Assert.AreEqual("Add {0 again? Bob", t.title, "a stray { \u2192 the text, a space, the name");
        Assert.AreEqual("} chat with {0} Bob", t.text, "a stray } \u2192 the text, a space, the name");
        Assert.AreEqual("{0 is in a group Bob", AddAgainRules.groupText("Bob", lookup), "the group text too");
        var missing = AddAgainRules.confirmTexts("Bob", k => null);
        Assert.AreEqual("", missing.title + missing.text + missing.ok, "a missing key gives empty texts, no throw");
        Assert.AreEqual("", AddAgainRules.groupText("Bob", k => null), "a missing group key gives an empty text");
    }

    [TestMethod]
    public void the_dialog_of_a_real_request_carries_a_hostile_nick_literally()
    {
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e, nick: "{1}")));
            Assert.IsTrue(Start(fx));
            Assert.AreEqual("Add {1} again?", fx.asked[0].title, "the nick is an argument, never a format");
            Answer(fx, false);
            var nameless = F((ADDR, C(e, nick: null)));
            Assert.IsTrue(Start(nameless));
            Assert.AreEqual("Add " + SHORT + " again?", nameless.asked[0].title, "no stored name: the short address");
            Answer(nameless, false);
        });
    }

    [TestMethod]
    public void logLine_is_one_of_four_fixed_lines_for_every_value()
    {
        Assert.AreEqual("[ADDAGAIN] sent", AddAgainRules.logLine(AddAgainRules.RunResult.Sent), "Sent");
        Assert.AreEqual("[ADDAGAIN] group", AddAgainRules.logLine(AddAgainRules.RunResult.Refused), "Refused");
        Assert.AreEqual("[ADDAGAIN] moved", AddAgainRules.logLine(AddAgainRules.RunResult.Moved), "Moved");
        Assert.AreEqual("[ADDAGAIN] failed", AddAgainRules.logLine(AddAgainRules.RunResult.Failed), "Failed");
        Assert.AreEqual("[ADDAGAIN] failed", AddAgainRules.logLine((AddAgainRules.RunResult)99), "an out-of-range value \u2192 failed");
        Assert.AreEqual("[ADDAGAIN] failed", AddAgainRules.logLine((AddAgainRules.RunResult)(-1)), "a negative value \u2192 failed");
        var all = new HashSet<string>();
        for (int v = -3; v < 12; v++) all.Add(AddAgainRules.logLine((AddAgainRules.RunResult)v));
        Assert.AreEqual("[ADDAGAIN] failed|[ADDAGAIN] group|[ADDAGAIN] moved|[ADDAGAIN] sent", string.Join("|", all.OrderBy(s => s, StringComparer.Ordinal)), "exactly four lines over 15 values");
    }

    // ───────────── the page's offer (a request runs only for the address the page's last answer offered, once) ─────────────

    [TestMethod]
    public void a_request_without_an_offer_for_that_page_and_address_is_not_ours()
    {
        Guard(() =>
        {
            object e = new object();
            var none = F((ADDR, C(e)));
            Assert.IsFalse(Start(none, offer: false), "no offer ever noted for the page \u2192 false");
            Assert.AreEqual("", none.seq(), "no offer: not even the lookup");
            const string OTHER = "4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUx";
            object pg = new object();
            AddAgainRules.noteOffer(pg, OTHER);
            var wrong = F((ADDR, C(e)));
            Assert.IsFalse(Start(wrong, page: pg, offer: false), "an offer for ANOTHER address \u2192 false");
            Assert.AreEqual("", wrong.seq(), "another address: nothing called");
            AddAgainRules.noteOffer(pg, ADDR.ToLowerInvariant());
            Assert.IsFalse(Start(wrong, page: pg, offer: false), "the address is compared exactly (ordinal), not by case");
            Assert.AreEqual("", wrong.seq(), "a case difference: nothing called");
            Assert.IsFalse(Start(wrong, address: "", page: pg, offer: false), "an empty address is never offered");
            Assert.IsFalse(AddAgainRules.isBusy, "a refusal never takes the latch");
        });
    }

    [TestMethod]
    public void a_no_keeps_the_offer_so_a_second_tap_asks_the_confirmation_again()
    {
        Guard(() =>
        {
            object e = new object(), pg = new object();
            var first = F((ADDR, C(e)));
            Assert.IsTrue(Start(first, page: pg), "the offered request is handled");
            Answer(first, false);
            Assert.AreEqual("find,confirm,answer:Unlatch", first.seq(), "a no: Unlatch");
            var second = F((ADDR, C(e)));
            Assert.IsTrue(Start(second, page: pg, offer: false), "after a no the same page, no new offer: the request is handled again");
            Assert.AreEqual(1, second.gates.Count, "the confirmation is asked again");
            Answer(second, false);
            var third = F((ADDR, C(e)));
            Assert.IsTrue(Start(third, page: pg, offer: false), "and a third time");
            Assert.AreEqual(1, third.asked.Count, "the confirmation is asked a third time");
            Answer(third, false);
        });
    }

    [TestMethod]
    public void an_empty_text_unlatch_and_the_busy_unlatch_keep_the_offer()
    {
        Guard(() =>
        {
            object e = new object(), pg = new object(), pg2 = new object();
            var empty = F((ADDR, C(e)));
            empty.sl.Remove("contact-new-addagain-text");
            Assert.IsTrue(Start(empty, page: pg), "a missing text: handled");
            Wait();
            Assert.AreEqual("find,answer:Unlatch", empty.seq(), "Unlatch, no dialog");
            var again = F((ADDR, C(e)));
            Assert.IsTrue(Start(again, page: pg, offer: false), "the offer stayed after the empty-text Unlatch");
            Answer(again, false);
            var open = F((ADDR, C(e)));
            Assert.IsTrue(Start(open), "one request is open");
            var busy = F((ADDR, C(e)));
            Assert.IsTrue(Start(busy, page: pg2), "a request of another page while one is open is answered Unlatch");
            Assert.AreEqual("find,answer:Unlatch", busy.seq(), "the busy Unlatch");
            Answer(open, false);
            var later = F((ADDR, C(e)));
            Assert.IsTrue(Start(later, page: pg2, offer: false), "the offer of the busy page stayed: a later tap asks");
            Answer(later, false);
        });
    }

    [TestMethod]
    public void a_state_that_moved_before_the_run_keeps_the_offer_and_a_run_clears_it_whatever_it_returns()
    {
        Guard(() =>
        {
            object e = new object(), other = new object(), pg = new object();
            var moved = F((ADDR, C(e)));
            Assert.IsTrue(Start(moved, page: pg));
            moved.store[ADDR] = C(other);
            Answer(moved, true);
            Assert.AreEqual("find,confirm,find,log:[ADDAGAIN] moved,answer:Unlatch", moved.seq(), "moved before the run: no run");
            var again = F((ADDR, C(e)));
            Assert.IsTrue(Start(again, page: pg, offer: false), "a moved state before the run keeps the offer");
            Answer(again, false);
            foreach (string how in new[] { "Sent", "Refused", "Failed", "Moved", "throws" })
            {
                object p2 = new object();
                var fx = F((ADDR, C(e)));
                if (how == "throws") fx.runThrows = true; else fx.result = (AddAgainRules.RunResult)Enum.Parse(typeof(AddAgainRules.RunResult), how);
                Assert.IsTrue(Start(fx, page: p2), how + ": handled");
                Answer(fx, true);
                Assert.AreEqual(1, fx.ran.Count, how + ": run once");
                var next = F((ADDR, C(e)));
                Assert.IsFalse(Start(next, page: p2, offer: false), how + ": after a run the offer is spent (no request without a new offer)");
                Assert.AreEqual("", next.seq(), how + ": nothing called");
            }
        });
    }

    [TestMethod]
    public void the_offer_is_cleared_after_the_second_lookup_right_before_run_and_not_before_the_confirmation()
    {
        Guard(() =>
        {
            object e = new object(), pg = new object();
            var fx = F((ADDR, C(e)));
            bool duringRunOffered = true;
            var probe = F((ADDR, C(e)));
            fx.duringRun = () => { duringRunOffered = AddAgainRules.isBusy && Start(probe, page: pg, offer: false); };
            Assert.IsTrue(Start(fx, page: pg));
            var whileOpen = F((ADDR, C(e)));
            Assert.IsTrue(Start(whileOpen, page: pg, offer: false), "while the dialog is open the offer is still there (the second tap is answered Unlatch)");
            Assert.AreEqual("find,answer:Unlatch", whileOpen.seq(), "busy Unlatch");
            Answer(fx, true);
            Assert.IsFalse(duringRunOffered, "inside run the offer is already spent");
            Assert.AreEqual(0, probe.gates.Count + probe.answers.Count, "the probe was refused without any call");
        });
    }

    [TestMethod]
    public void a_log_that_throws_still_answers_by_the_result()
    {
        Guard(() =>
        {
            object e = new object();
            foreach (var (result, answer) in new[] { (AddAgainRules.RunResult.Sent, AddAgainRules.Answer.Sent), (AddAgainRules.RunResult.Refused, AddAgainRules.Answer.Group),
                (AddAgainRules.RunResult.Failed, AddAgainRules.Answer.Failed), (AddAgainRules.RunResult.Moved, AddAgainRules.Answer.Unlatch) })
            {
                var fx = F((ADDR, C(e)));
                fx.logThrows = true;
                fx.result = result;
                Assert.IsTrue(Start(fx));
                Answer(fx, true);
                Assert.AreEqual(1, fx.answers.Count, result + ": ONE answer");
                Assert.AreEqual(answer, fx.answers[0].a, result + ": the answer follows the result although the log threw");
            }
        });
    }

    [TestMethod]
    public void noteOffer_with_an_empty_address_clears_the_offer()
    {
        Guard(() =>
        {
            object e = new object(), pg = new object();
            AddAgainRules.noteOffer(pg, ADDR);
            AddAgainRules.noteOffer(pg, "");
            var fx = F((ADDR, C(e)));
            Assert.IsFalse(Start(fx, page: pg, offer: false), "noteOffer(page, \"\") clears the page's offer");
            Assert.AreEqual("", fx.seq(), "nothing called");
            AddAgainRules.noteOffer(pg, ADDR);
            AddAgainRules.noteOffer(pg, null!);
            Assert.IsFalse(Start(fx, page: pg, offer: false), "a null routing clears it too");
            AddAgainRules.noteOffer(pg, ADDR);
            const string OTHER = "4JsLSmAF4yp3j1T5gcrAkiFF2fYJSe4XM7rJBngtPmPUx";
            AddAgainRules.noteOffer(pg, OTHER);
            Assert.IsFalse(Start(fx, page: pg, offer: false), "a later offer REPLACES the earlier one (the old address is no longer offered)");
            Assert.AreEqual("", fx.seq(), "nothing called");
        });
    }

    [TestMethod]
    public void offers_are_per_page()
    {
        Guard(() =>
        {
            object e = new object(), a = new object(), b = new object();
            AddAgainRules.noteOffer(a, ADDR);
            var fxb = F((ADDR, C(e)));
            Assert.IsFalse(Start(fxb, page: b, offer: false), "page A's offer does not open page B");
            Assert.AreEqual("", fxb.seq(), "page B: nothing called");
            var fxa = F((ADDR, C(e)));
            Assert.IsTrue(Start(fxa, page: a, offer: false), "page A's own offer is still there after B's refusal");
            Answer(fxa, false);
            AddAgainRules.noteOffer(a, ADDR);
            AddAgainRules.noteOffer(b, "");
            Assert.IsFalse(Start(fxb, page: b, offer: false), "clearing B's offer leaves A's alone and B refused");
            Assert.IsTrue(Start(fxa, page: a, offer: false), "A is still offered");
            Answer(fxa, false, 1);
        });
    }

    // ───────────── a missing text: no dialog ─────────────

    [TestMethod]
    public void an_empty_title_text_or_ok_unlatches_and_never_asks()
    {
        Guard(() =>
        {
            object e = new object();
            foreach (string key in new[] { "contact-new-addagain-title", "contact-new-addagain-text", "contact-new-addagain-ok" })
            {
                foreach (string how in new[] { "missing", "empty" })
                {
                    var fx = F((ADDR, C(e)));
                    if (how == "missing") fx.sl.Remove(key); else fx.sl[key] = "";
                    Assert.IsTrue(Start(fx), key + " " + how + ": handled here");
                    Wait();
                    Assert.AreEqual("find,answer:Unlatch", fx.seq(), key + " " + how + ": Unlatch, confirm never called, nothing run or logged");
                    Assert.AreEqual(0, fx.asked.Count + fx.gates.Count + fx.ran.Count + fx.logs.Count, key + " " + how + ": no dialog, run or log");
                    Assert.AreEqual("", fx.answers[0].m, key + " " + how + ": no message");
                    Assert.IsFalse(AddAgainRules.isBusy, key + " " + how + ": the latch is free");
                }
            }
        });
    }

    // ───────────── a remove or an add that did not finish ─────────────

    [TestMethod]
    public void a_failed_run_answers_failed_with_the_name_and_never_a_quiet_unlatch()
    {
        Guard(() =>
        {
            object e = new object();
            foreach (bool throws in new[] { false, true })
            {
                var fx = F((ADDR, C(e)));
                if (throws) fx.runThrows = true; else fx.result = AddAgainRules.RunResult.Failed;
                Assert.IsTrue(Start(fx));
                Answer(fx, true);
                Assert.AreEqual(1, fx.answers.Count, (throws ? "a throwing run" : "RunResult.Failed") + ": ONE answer");
                Assert.AreEqual(AddAgainRules.Answer.Failed, fx.answers[0].a, (throws ? "a throwing run" : "RunResult.Failed") + ": the answer is Failed, not Unlatch");
                Assert.AreEqual("Bob could not be added again.", fx.answers[0].m, "the failed text holds the name");
                Assert.AreEqual("[ADDAGAIN] failed", fx.logs[0], "the failed line");
            }
            var nameless = F((ADDR, C(e, nick: null)));
            nameless.result = AddAgainRules.RunResult.Failed;
            Assert.IsTrue(Start(nameless));
            Answer(nameless, true);
            Assert.AreEqual(SHORT + " could not be added again.", nameless.answers[0].m, "no stored name: the short address");
        });
    }

    [TestMethod]
    public void failedText_puts_the_name_only_into_the_zero_argument()
    {
        var sl = new Dictionary<string, string?> { { "contact-new-addagain-failed", "{0}: not added again ({0})." } };
        Func<string, string?> lookup = k => sl.TryGetValue(k, out var v) ? v : null;
        Assert.AreEqual("Bob: not added again (Bob).", AddAgainRules.failedText("Bob", lookup), "every {0}");
        foreach (string hostile in new[] { "{0}", "{1}", "{{0}}", "$&", "$1", "a}b", "{name}", "%s", "{0:X}" })
            Assert.AreEqual(hostile + ": not added again (" + hostile + ").", AddAgainRules.failedText(hostile, lookup), "the name '" + hostile + "' stays literal in the failed text");
        sl["contact-new-addagain-failed"] = "{0 not added";
        Assert.AreEqual("{0 not added Bob", AddAgainRules.failedText("Bob", lookup), "a stray brace \u2192 the text, a space, the name");
        Assert.AreEqual("", AddAgainRules.failedText("Bob", k => null), "a missing key gives an empty text, no throw");
        Guard(() =>
        {
            object e = new object();
            var fx = F((ADDR, C(e, nick: "{1} $& a}b")));
            fx.result = AddAgainRules.RunResult.Failed;
            Assert.IsTrue(Start(fx));
            Answer(fx, true);
            Assert.AreEqual("{1} $& a}b could not be added again.", fx.answers[0].m, "a hostile nick stays literal in the answer of a real request");
        });
    }

    // ───────────── the switch ─────────────

    [TestMethod]
    public void switch_rule_and_the_flags_line()
    {
        Assert.AreEqual("[FLAGS] addagain on=1", AddAgainFlags.flagsLine(true), "the line, ON");
        Assert.AreEqual("[FLAGS] addagain on=0", AddAgainFlags.flagsLine(false), "the line, OFF");
        Assert.AreEqual("flagAddAgain", AddAgainFlags.OnKey, "the key");
        var P = Preferences.Default;
        P.d.TryGetValue("devMode", out string? keepDev);
        P.d.TryGetValue(AddAgainFlags.OnKey, out string? keepKey);
        var L = IXICore.Meta.Logging.lines;
        string last() { lock (L) { return L[L.Count - 1]; } }
        void setup(bool? dev, int? stored)
        {
            P.d.Remove("devMode"); P.d.Remove(AddAgainFlags.OnKey);
            if (dev != null) P.Set("devMode", dev.Value);
            if (stored != null) P.Set(AddAgainFlags.OnKey, stored.Value);
            AddAgainFlags.read();
        }
        try
        {
            setup(false, null);
            Assert.IsTrue(AddAgainFlags.On && last() == "[FLAGS] addagain on=1", "absent, not dev mode \u2192 ON, the line says 1");
            setup(false, 0);
            Assert.IsTrue(AddAgainFlags.On && last() == "[FLAGS] addagain on=1", "a stored 0 outside dev mode is ignored \u2192 ON");
            setup(false, 1);
            Assert.IsTrue(AddAgainFlags.On, "stored 1 \u2192 ON");
            setup(true, 0);
            Assert.IsTrue(!AddAgainFlags.On && last() == "[FLAGS] addagain on=0", "a stored 0 in dev mode \u2192 OFF, the line says 0");
            setup(true, 1);
            Assert.IsTrue(AddAgainFlags.On && last() == "[FLAGS] addagain on=1", "stored 1 in dev mode \u2192 ON");
            setup(true, 7);
            Assert.IsTrue(AddAgainFlags.On, "a stray value in dev mode \u2192 ON (only 0 turns it off)");
            setup(true, null);
            Assert.IsTrue(AddAgainFlags.On, "absent in dev mode \u2192 ON");
        }
        finally
        {
            P.d.Remove("devMode"); P.d.Remove(AddAgainFlags.OnKey);
            if (keepDev != null) P.d["devMode"] = keepDev;
            if (keepKey != null) P.d[AddAgainFlags.OnKey] = keepKey;
            AddAgainFlags.read();
        }
    }

    [TestMethod]
    public void switch_row_and_flag()
    {
        // honesttick re-base: ten rows; openfail is the tenth, so addagain is the ninth, no longer the last (the rule is unchanged)
        var rows = SwitchRowRules.Rows;
        // fixb7 re-base (the value of train 7): pushrow follows openfail as the eleventh row; the ninth row and its rules are unchanged
        Assert.AreEqual(18, rows.Length, "eighteen Developer rows");
        Assert.AreEqual("netpause", rows[7].Name, "netpause is the eighth");
        Assert.AreEqual("addagain", rows[8].Name, "addagain is the ninth row");
        Assert.AreEqual("flagAddAgain", rows[8].Key, "its key");
        Assert.AreEqual(AddAgainFlags.OnKey, rows[8].Key, "the key is the switch const");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:addagain:0", out string key, out string tail) && key == "flagAddAgain" && tail == "0", "addagain:0 \u2192 flagAddAgain, tail 0");
        Assert.IsTrue(SwitchRowRules.devSwitchVerb("ixian:devflash:addagain:1", out key, out tail) && key == "flagAddAgain" && tail == "1", "addagain:1 \u2192 tail 1");
        Assert.AreEqual(1, NetPauseFlags.rowAbsent(AddAgainFlags.OnKey), "the Developer row of an absent key shows ON (the switch is ON by default)");
        string[] got = SwitchRowRules.positionsArg(k => k == AddAgainFlags.OnKey ? 0 : 1).Split(',');
        Assert.AreEqual("0", got[8], "the ninth digit is the addagain row");
        Assert.AreEqual("1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1", string.Join(",", got.Where((_, i) => i != 8)), "and only it");
    }
}
