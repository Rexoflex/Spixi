// The sign-off rule of Android (Spixi/Utils/PushSignOffRules.cs) and the push gate of the iPhone's extension (Spixi-PushService/SpixiPushGate.cs), EXECUTED.
// NOT shown: the callers (SPushService.cs and SNotificationPrefs.cs run in scripts/pins-pushfix/account-run.mjs, by hand), the app's writer of the shared file (SPushPrefsShare.cs) and
// what iOS does with the content: only the iPhone build compiles them. DELIBERATE BREAKS: scripts/pins-pushfix/breaks.mjs.
using System.Collections.Generic;
using Foundation;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using OneSignalNotificationServiceExtension;
using SPIXI;
using UserNotifications;

[TestClass]
public class PushFixTests
{
    private const string Addr = "4Ek8rHNbDrRKpaSNkPkZ3VyXzWqMHoTUbVgkyrmJ3TcH5ZbEkGLsQ1Dms3hNfJCBf";   // the shape only
    private static string op(string name) => "{\"onesignalId\":\"u\",\"name\":\"" + name + "\",\"id\":\"1\"}";

    [TestMethod]
    public void a_request_of_the_sign_off_in_the_list_still_waits()
    {
        foreach (string name in new[] { "delete-tag", "set-tag", "update-subscription", "create-subscription", "transfer-subscription", "login-user" })
            Assert.IsTrue(PushSignOffRules.waits("[" + op("track-session-end") + "," + op(name) + "]"), name);
    }

    [TestMethod]
    public void the_counts_of_a_session_do_not_hold_the_sign_off_open()
    {
        Assert.IsFalse(PushSignOffRules.waits("[]"));
        Assert.IsFalse(PushSignOffRules.waits("[" + op("track-session-start") + "," + op("track-session-end") + "," + op("refresh-user") + "]"));
        Assert.IsFalse(PushSignOffRules.waits("[{\"name\":\"track-session-end\",\"value\":\"delete-tag\"}]"), "only the name of a request counts");
    }

    [TestMethod]
    public void a_list_that_is_missing_says_still_waits() => Assert.IsTrue(PushSignOffRules.waits(null));

    private static SpixiPushGate.Verdict decide(string json, string? fa) => SpixiPushGate.decide(SpixiPushGate.parse(json), fa);

    [TestMethod]
    public void with_the_mark_no_push_is_shown()
    {
        Assert.AreEqual(SpixiPushGate.Action.Suppress, decide("{\"v\":1,\"deleted\":true}", Addr).action);
        Assert.AreEqual(SpixiPushGate.Action.Suppress, decide("{\"v\":1,\"deleted\":true}", null).action);
    }

    [TestMethod]
    public void a_mark_that_is_missing_or_cannot_be_read_shows_the_push()
    {
        foreach (string json in new[] { "", "{", "{\"v\":1}", "{\"v\":1,\"enabled\":true,\"muted\":[]}", "{\"v\":1,\"deleted\":\"x\"}", "{\"v\":2,\"deleted\":true}" })
        {
            SpixiPushGate.Verdict v = decide(json, Addr);
            Assert.AreEqual(SpixiPushGate.Action.Show, v.action, json); Assert.AreEqual(Addr, v.thread, json);
        }
    }

    [TestMethod]
    public void mute_and_the_master_decide_as_before()
    {
        Assert.AreEqual(SpixiPushGate.Action.Suppress, decide("{\"v\":1,\"muted\":[\"" + Addr + "\"]}", Addr).action);
        Assert.AreEqual(SpixiPushGate.Action.Suppress, decide("{\"v\":1,\"enabled\":false}", null).action);
        Assert.AreEqual("Ana", decide("{\"v\":1,\"senderName\":true,\"nicks\":{\"" + Addr + "\":\"Ana\"}}", Addr).senderName);
    }

    [TestMethod]
    public void no_readable_sender_gets_our_own_words()
    {
        foreach (string? fa in new[] { null, "", "x", "https://a.example/0OIl", Addr + "!", new string('1', 101) })
            foreach (string json in new[] { "", "{\"v\":1}" }) Assert.AreEqual(SpixiPushGate.Action.Neutral, decide(json, fa).action, json + " " + fa);
        foreach (int n in new[] { 48, 66 }) Assert.IsTrue(SpixiPushGate.looksLikeAddress((Addr + Addr).Substring(0, n)));
    }

    [TestMethod]
    public void the_neutral_text_keeps_nothing_of_the_push_but_the_sound()
    {
        var sound = new UNNotificationSound(); var custom = new NSDictionary(); custom.d[new NSString("i")] = new NSString("id-1"); custom.d[new NSString("u")] = new NSString("link"); var info = NSDictionary.FromObjectAndKey(custom, new NSString("custom"));
        var c = new UNMutableNotificationContent { Title = "t", Subtitle = "s", Body = "b", CategoryIdentifier = "buttons", Sound = sound, Attachments = new UNNotificationAttachment[1], UserInfo = info };
        SpixiPushGate.neutral(c);
        Assert.AreEqual("Spixi||New Message|", c.Title + "|" + c.Subtitle + "|" + c.Body + "|" + c.CategoryIdentifier);
        Assert.AreEqual(0, c.Attachments.Length); Assert.AreEqual(1, c.UserInfo.Count); c.UserInfo.TryGetValue(new NSString("custom"), out var left); Assert.AreEqual(1, ((NSDictionary)left!).Count); Assert.IsTrue(((NSDictionary)left).TryGetValue(new NSString("i"), out _));   // only the id: no link
        foreach (var odd in new[] { new NSDictionary(), NSDictionary.FromObjectAndKey(new NSString("link"), new NSString("custom")) }) { c.UserInfo = odd; SpixiPushGate.neutral(c); Assert.AreEqual(0, c.UserInfo.Count); }
        Assert.IsTrue(ReferenceEquals(sound, c.Sound));
    }
    [TestMethod]
    public void the_group_is_the_one_of_the_info_plist()
    {
        NSBundle.MainBundle.info["OneSignal_app_groups_key"] = new NSString("group.a.b");
        Assert.IsTrue(SpixiPushGate.storePath() == null); Assert.AreEqual("group.a.b", NSFileManager.asked);
        NSBundle.MainBundle.info.Clear();
        Assert.IsTrue(SpixiPushGate.load() == null); Assert.AreEqual("", NSFileManager.asked);   // no key: no store, and the push is shown
    }
}
