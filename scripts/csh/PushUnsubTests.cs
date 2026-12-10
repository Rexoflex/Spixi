// The Android push unsubscribe — PushUnsubRules of Spixi/Utils/PushUnsubRules.cs, EXECUTED. The cases come from the two tables
// of docs/contract-pushoff.md § 4.1 (and the Later step of review round 1), not from the code: atTrigger row by row (each input
// on its own, from a state where every other input allows a try), an automatic trigger within the gap (Later when the gap alone
// holds, and when a call is in flight; None when another condition fails too; the switch and the start never held, and a call
// in flight gives them None), the gap at its edges, atAnswer row by row
// (moved Off / moved On / 2xx / 404 and 410 / a 3xx / every other status), the exact url and body texts, and every refusal class of url (an id with a slash, a
// dot-dot, a query mark, 35 and 37 characters, a non-hex letter, a bad app id) and of body (a token with a quote, a
// backslash, a space, a control character, empty, 4,097 characters).
// NOT shown: SPushService.cs (the Android caller: the SDK reads, the PATCH, the marker, the hook) is compiled by the Android
// build only — scripts/pins-pushoff/a-cs.mjs holds its text.
// DELIBERATE BREAKS: scripts/pins-pushoff/breaks-a.mjs (the kind 'csh' rows), one mutation each in a copy, then
// node scripts/run-csh.mjs.
using System;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;

[TestClass]
public class PushUnsubTests
{
    private const string App = "af20710d-7d68-4038-94a4-2896f3029263";
    private const string Id = "1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d";
    private const string Token = "dXk3_Ab-9z:APA91bH-x9Yz_0Q";
    private const PushUnsubStep None = PushUnsubStep.None, Send = PushUnsubStep.Send, Done = PushUnsubStep.Done, Later = PushUnsubStep.Later;

    /** atTrigger from the state where every input allows a try; one argument changed per call. */
    private static PushUnsubStep trig(bool enabled = false, bool done = false, bool ready = true, bool online = true, bool busy = false,
        bool auto = false, long since = 0, string? id = Id, string? token = Token) => PushUnsubRules.atTrigger(enabled, done, ready, online, busy, auto, since, id, token);

    /** An id of 36 characters with one character replaced. */
    private static string idWith(int at, char c) => Id.Substring(0, at) + c + Id.Substring(at + 1);

    [TestMethod]
    public void trigger_sends_when_every_input_allows()
    {
        Assert.AreEqual(Send, trig(), "every input allows a try");
        Assert.AreEqual(Send, trig(id: Id.ToUpperInvariant()), "an id in capitals is a UUID too");
    }

    [TestMethod]
    public void trigger_enabled_on_is_none() => Assert.AreEqual(None, trig(enabled: true), "On: nothing to unsubscribe");

    [TestMethod]
    public void trigger_done_is_none() => Assert.AreEqual(None, trig(done: true), "proven once: nothing more is sent");

    [TestMethod]
    public void trigger_not_ready_is_none() => Assert.AreEqual(None, trig(ready: false), "the SDK not up: no id and no token to read");

    [TestMethod]
    public void trigger_offline_is_none() => Assert.AreEqual(None, trig(online: false), "offline: it stays owed, no try");

    [TestMethod]
    public void trigger_busy_is_none()
    {
        Assert.AreEqual(None, trig(busy: true), "one call at a time: the switch and the start are not deferred");
        Assert.AreEqual(None, trig(busy: true, since: PushUnsubRules.GapMs * 10), "one call at a time, the gap passed");
    }

    [TestMethod]
    public void trigger_auto_within_the_gap_is_later()
    {
        Assert.AreEqual(Later, trig(auto: true, since: 0), "an automatic trigger right after a try: later");
        Assert.AreEqual(Later, trig(auto: true, since: PushUnsubRules.GapMs - 1), "an automatic trigger 1 ms before the gap ends: later");
    }

    [TestMethod]
    public void trigger_switch_and_start_are_never_held()
    {
        Assert.AreEqual(Send, trig(auto: false, since: 0), "the switch and the start are never held");
        Assert.AreEqual(Send, trig(auto: false, since: PushUnsubRules.GapMs - 1), "the switch and the start are never held (inside the gap)");
    }

    [TestMethod]
    public void trigger_held_and_another_failing_is_none()
    {
        Assert.AreEqual(None, trig(auto: true, enabled: true), "held, and On");
        Assert.AreEqual(None, trig(auto: true, done: true), "held, and proven");
        Assert.AreEqual(None, trig(auto: true, ready: false), "held, and the SDK not up");
        Assert.AreEqual(None, trig(auto: true, online: false), "held, and offline");
        Assert.AreEqual(None, trig(auto: true, id: ""), "held, and no server id");
        Assert.AreEqual(None, trig(auto: true, token: null), "held, and no token");
    }

    [TestMethod]
    public void trigger_auto_with_a_call_in_flight_is_later()
    {
        Assert.AreEqual(Later, trig(auto: true, busy: true, since: PushUnsubRules.GapMs * 10), "a call in flight, the gap passed: later");
        Assert.AreEqual(Later, trig(auto: true, busy: true, since: 0), "a call in flight, the gap not passed: later");
    }

    [TestMethod]
    public void trigger_auto_busy_and_another_failing_is_none()
    {
        Assert.AreEqual(None, trig(auto: true, busy: true, enabled: true), "in flight, and On");
        Assert.AreEqual(None, trig(auto: true, busy: true, done: true), "in flight, and proven");
        Assert.AreEqual(None, trig(auto: true, busy: true, ready: false), "in flight, and the SDK not up");
        Assert.AreEqual(None, trig(auto: true, busy: true, online: false), "in flight, and offline");
        Assert.AreEqual(None, trig(auto: true, busy: true, id: ""), "in flight, and no server id");
        Assert.AreEqual(None, trig(auto: true, busy: true, token: null), "in flight, and no token");
    }

    [TestMethod]
    public void trigger_gap_at_its_edges()
    {
        Assert.AreEqual(60000L, PushUnsubRules.GapMs, "the gap is 60 s");
        Assert.AreEqual(Send, trig(auto: true, since: PushUnsubRules.GapMs), "an automatic trigger exactly one gap after the last try");
        Assert.AreEqual(Send, trig(auto: true, since: PushUnsubRules.GapMs + 1), "an automatic trigger 1 ms after the gap");
        Assert.AreEqual(Send, trig(auto: true, since: PushUnsubRules.GapMs * 10), "an automatic trigger long after the last try");
    }

    [TestMethod]
    public void trigger_needs_a_server_id()
    {
        Assert.AreEqual(None, trig(id: ""), "\"\" = the SDK has no server id yet: it stays owed");
        Assert.AreEqual(None, trig(id: null), "no id");
        Assert.AreEqual(None, trig(id: Id.Replace("-", "")), "hex digits without the dashes (32 characters)");
        Assert.AreEqual(None, trig(id: idWith(8, '0').Substring(0, 9) + "-" + Id.Substring(10)), "a dash out of its place");
    }

    [TestMethod]
    public void trigger_needs_a_checked_token()
    {
        Assert.AreEqual(None, trig(token: null), "no token");
        Assert.AreEqual(None, trig(token: Token + "{"), "a token with a brace");
    }

    [TestMethod]
    public void answer_moved_and_off_asks_again()
    {
        foreach (int s in new[] { 0, 200, 204, 404, 410, 429, 500 })
            Assert.AreEqual(Send, PushUnsubRules.atAnswer(s, false, true), "moved, Off now: ask again (status " + s + ")");
    }

    [TestMethod]
    public void answer_moved_and_on_is_none()
    {
        foreach (int s in new[] { 0, 200, 204, 404, 410, 429, 500 })
            Assert.AreEqual(None, PushUnsubRules.atAnswer(s, true, true), "moved, On now: nothing owed (status " + s + ")");
    }

    [TestMethod]
    public void answer_2xx_is_done()
    {
        foreach (int s in new[] { 200, 201, 202, 204, 250, 299 })
            Assert.AreEqual(Done, PushUnsubRules.atAnswer(s, false, false), "the server answered " + s + ": disabled");
    }

    [TestMethod]
    public void answer_404_and_410_are_done()
    {
        Assert.AreEqual(Done, PushUnsubRules.atAnswer(404, false, false), "404: no such subscription");
        Assert.AreEqual(Done, PushUnsubRules.atAnswer(410, false, false), "410: no such subscription");
    }

    [TestMethod]
    public void answer_any_other_status_is_none()
    {
        foreach (int s in new[] { 0, -1, 100, 199, 300, 301, 304, 400, 401, 403, 405, 409, 411, 429, 500, 502, 503, 504 })
            Assert.AreEqual(None, PushUnsubRules.atAnswer(s, false, false), "not proven: status " + s);
    }

    [TestMethod]
    public void answer_3xx_is_none()
    {
        foreach (int s in new[] { 301, 302, 307, 308 })
            Assert.AreEqual(None, PushUnsubRules.atAnswer(s, false, false), "a redirect is not followed and proves nothing: status " + s);
    }

    [TestMethod]
    public void url_exact_text()
    {
        Assert.AreEqual("https://api.onesignal.com/apps/" + App + "/subscriptions/" + Id, PushUnsubRules.url(App, Id));
        Assert.AreEqual("https://api.onesignal.com/apps/" + App + "/subscriptions/" + Id.ToUpperInvariant(), PushUnsubRules.url(App, Id.ToUpperInvariant()));
    }

    [TestMethod]
    public void url_refuses_a_slash() => Assert.IsTrue(PushUnsubRules.url(App, idWith(35, '/')) == null, "an id with a slash");

    [TestMethod]
    public void url_refuses_a_dot_dot() => Assert.IsTrue(PushUnsubRules.url(App, Id.Substring(0, 34) + "..") == null, "an id that ends in a dot-dot");

    [TestMethod]
    public void url_refuses_a_query_mark() => Assert.IsTrue(PushUnsubRules.url(App, idWith(30, '?')) == null, "an id with a query mark");

    [TestMethod]
    public void url_refuses_35_and_37_characters()
    {
        Assert.IsTrue(PushUnsubRules.url(App, Id.Substring(0, 35)) == null, "35 characters");
        Assert.IsTrue(PushUnsubRules.url(App, Id + "a") == null, "37 characters");
    }

    [TestMethod]
    public void url_refuses_a_non_hex_letter()
    {
        Assert.IsTrue(PushUnsubRules.url(App, idWith(0, 'g')) == null, "an id with a 'g'");
        Assert.IsTrue(PushUnsubRules.url(App, idWith(20, 'Z')) == null, "an id with a 'Z'");
    }

    [TestMethod]
    public void url_refuses_a_hex_digit_at_a_dash()
    {
        Assert.IsTrue(PushUnsubRules.url(App, Id.Replace("-", "") + "abcd") == null, "36 hex digits, no dash");
        foreach (int at in new[] { 8, 13, 18, 23 })
            Assert.IsTrue(PushUnsubRules.url(App, idWith(at, 'a')) == null, "a hex digit in place of the dash at " + at);
    }

    [TestMethod]
    public void url_refuses_a_non_ascii_digit()
    {
        Assert.IsTrue(PushUnsubRules.url(App, idWith(0, '\u0663')) == null, "an Arabic-Indic digit three");
        Assert.IsTrue(PushUnsubRules.url(App, idWith(35, '\uFF11')) == null, "a fullwidth digit one");
    }

    [TestMethod]
    public void url_refuses_a_fullwidth_hex_letter()
    {
        Assert.IsTrue(PushUnsubRules.url(App, idWith(0, '\uFF21')) == null, "a fullwidth A");
        Assert.IsTrue(PushUnsubRules.url(App, idWith(35, '\uFF26')) == null, "a fullwidth F");
    }

    [TestMethod]
    public void url_refuses_a_36_character_app_id_that_is_not_a_uuid()
    {
        Assert.IsTrue(PushUnsubRules.url(new string('x', 36), Id) == null, "36 x");
        Assert.IsTrue(PushUnsubRules.url(new string('a', 36), Id) == null, "36 hex digits, no dash");
    }

    [TestMethod]
    public void url_refuses_a_bad_app_id()
    {
        Assert.IsTrue(PushUnsubRules.url("", Id) == null, "an empty app id");
        Assert.IsTrue(PushUnsubRules.url(null, Id) == null, "no app id");
        Assert.IsTrue(PushUnsubRules.url(App.Substring(0, 35), Id) == null, "an app id of 35 characters");
    }

    [TestMethod]
    public void body_exact_text()
    {
        Assert.AreEqual("{\"subscription\":{\"type\":\"AndroidPush\",\"token\":\"" + Token + "\",\"enabled\":false,\"notification_types\":-2}}", PushUnsubRules.body(Token));
        Assert.AreEqual("{\"subscription\":{\"type\":\"AndroidPush\",\"token\":\"x\",\"enabled\":false,\"notification_types\":-2}}", PushUnsubRules.body("x"), "one character");
    }

    [TestMethod]
    public void body_refuses_a_quote() => Assert.IsTrue(PushUnsubRules.body("ab\"cd") == null, "a token with a quote");

    [TestMethod]
    public void body_refuses_a_backslash() => Assert.IsTrue(PushUnsubRules.body("ab\\cd") == null, "a token with a backslash");

    [TestMethod]
    public void body_refuses_a_space() => Assert.IsTrue(PushUnsubRules.body("ab cd") == null, "a token with a space");

    [TestMethod]
    public void body_refuses_a_control_character()
    {
        Assert.IsTrue(PushUnsubRules.body("ab\ncd") == null, "a token with a newline");
        Assert.IsTrue(PushUnsubRules.body("ab\u0000cd") == null, "a token with a NUL");
    }

    [TestMethod]
    public void body_refuses_empty()
    {
        Assert.IsTrue(PushUnsubRules.body("") == null, "an empty token");
        Assert.IsTrue(PushUnsubRules.body(null) == null, "no token");
    }

    /** Each side of each allowed range: the edge characters pass, their neighbours outside the ranges are refused. */
    [TestMethod]
    public void body_token_edges()
    {
        foreach (char c in new[] { 'A', 'Z', 'a', 'z', '0', '9', '_', ':', '-' })
            Assert.IsTrue(PushUnsubRules.body("ab" + c + "cd") != null, "allowed: " + c);
        foreach (char c in new[] { '@', '[', '`', '{', '/', ';', '.', '+', '=', '\u00E9', '\u042F', '\uFF21', '\u0663' })
            Assert.IsTrue(PushUnsubRules.body("ab" + c + "cd") == null, "refused: U+" + ((int)c).ToString("X4"));
    }

    [TestMethod]
    public void body_length_edges()
    {
        Assert.IsTrue(PushUnsubRules.body(new string('a', 4096)) != null, "4,096 characters pass");
        Assert.IsTrue(PushUnsubRules.body(new string('a', 4097)) == null, "4,097 characters are refused");
    }
}
