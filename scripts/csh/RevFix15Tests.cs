// revfix15 (P187), EXECUTED on the real files.
// NOTICES: SNotificationPrefs.rowGoes (iPhone and Mac) over the contact list of the stubs: which row of the notification centre goes at a tick.
// FOLDERS: WipeRest.accountFolders on real folders, and the storage of the mini apps (MiniAppStorage with its own write loop).
// NOT here: how the two platforms read a row, the order inside SettingsPage.wipeEverything, the window and the focus on Windows (scripts/pins-revfix15/a-cs.mjs,
//   scripts/pins-revfix2/keycover-run.mjs).
// DELIBERATE BREAKS: scripts/pins-revfix15/breaks.mjs.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Threading;
using IXICore.Streaming;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using SPIXI;
using SPIXI.Meta;
using SPIXI.MiniApps;

[TestClass]
public class RevFix15Tests
{
    /* ---- the notices ---- */
    static readonly DateTime T = new DateTime(2026, 1, 1, 12, 0, 0, DateTimeKind.Utc);
    static Friend who(string address, int unread, FriendType type = FriendType.Normal, params string[] members) =>
        new Friend { walletAddress = new IXICore.Address(address), type = type, metaData = new FriendMetaData { unreadMessageCount = unread }, users = type == FriendType.Normal ? null : new BotUsers { all = members.ToHashSet() } };

    /** `from` in a row; `pushed` = seconds from the last fetch to the delivery of a row of the push provider, null = a row that the app posted. */
    static bool goes(string? from, int? pushed, Friend[] list, bool call = false, bool loaded = true)
    {
        try
        {
            FriendList.friends.Clear(); FriendList.friends.AddRange(list);
            FriendList.one = list.FirstOrDefault(f => f.walletAddress.ToString() == from); FriendList.gone = FriendList.one == null;
            FriendList.unread = list.Sum(f => f.metaData.unreadMessageCount); FriendList.contactsLoaded = loaded;
            SNotificationPrefs.fetchedAt = T;
            return SNotificationPrefs.rowGoes(call, from, pushed == null ? null : T.AddSeconds(pushed.Value));
        }
        finally { FriendList.friends.Clear(); FriendList.one = null; FriendList.gone = false; FriendList.unread = 0; FriendList.contactsLoaded = true; SNotificationPrefs.fetchedAt = DateTime.MinValue; }
    }

    [TestMethod]
    public void a_row_of_the_app_goes_when_its_own_chat_is_read()
    {
        Friend read = who("Ann", 0), unread = who("Ben", 2);
        Assert.IsTrue(goes("Ann", null, new[] { read, unread }), "read, while another chat is unread");
        Assert.IsFalse(goes("Ben", null, new[] { read, unread }), "unread: it stays while the app is open");
        Assert.IsTrue(goes("Cid", null, new[] { read, unread }), "the contact is gone");
        Assert.IsFalse(goes("Ann", null, new[] { read }, call: true), "a missed call stays until its chat is open");
        read.approved = false;
        Assert.IsFalse(goes("Ann", null, new[] { read }), "a contact request that waits");
    }

    [TestMethod]
    public void a_row_of_the_push_provider_says_who_wrote_and_not_where()
    {
        Friend read = who("Ann", 0), ben = who("Ben", 1);
        Assert.IsTrue(goes("Ann", -5, new[] { read, ben }), "his chat is read and no group with him is unread");
        Assert.IsFalse(goes("Ann", -5, new[] { who("Ann", 1), ben }), "his chat is unread");
        Assert.IsFalse(goes("Ann", -5, new[] { read, who("G", 3, FriendType.Group, "Ann", "Ben") }), "an unread group with him: the message can be there");
        Assert.IsTrue(goes("Ann", -5, new[] { read, who("G", 3, FriendType.Group, "Ben") }), "an unread group without him");
        Assert.IsTrue(goes("Ann", null, new[] { read, who("G", 3, FriendType.Group, "Ann") }), "a row of the app names its chat: the group does not count");
        Friend dan = who("Dan", 0); dan.approved = false;
        Assert.IsFalse(goes("Dan", -5, new[] { dan, who("G", 0, FriendType.Group, "Dan") }), "his contact request waits: the row can be the one of the request");
    }

    [TestMethod]
    public void a_row_whose_chat_is_not_known_goes_only_when_nothing_is_unread()
    {
        foreach (string? from in new[] { "Cid", "", null })
        {
            Assert.IsFalse(goes(from, -5, new[] { who("Ann", 0), who("Ben", 1) }), "one chat is unread: " + from);
            Assert.IsTrue(goes(from, -5, new[] { who("Ann", 0), who("Ben", 0) }), "all is read: " + from);
        }
    }

    [TestMethod]
    public void nothing_goes_before_the_messages_and_the_contacts_are_there()
    {
        Friend[] read = { who("Ann", 0) };
        Assert.IsFalse(goes("Ann", 5, read), "pushed after the last fetch: its message is not in the chat yet");
        Assert.IsFalse(goes("Ann", 0, read), "in the same moment");
        Assert.IsTrue(goes("Ann", null, read), "a row of the app is posted when its message is there");
        Assert.IsFalse(goes("Ann", null, read, loaded: false) || goes("Ann", -5, read, loaded: false) || goes(null, -5, read, loaded: false), "the contact list is not loaded: nobody is a stranger");
    }

    /* ---- Delete account: the folders ---- */
    static string temp() { string d = Path.Combine(Path.GetTempPath(), "rf15-" + Guid.NewGuid().ToString("N")); Directory.CreateDirectory(d); return d; }
    static string put(params string[] parts) { string f = Path.Combine(parts); Directory.CreateDirectory(Path.GetDirectoryName(f)!); File.WriteAllText(f, "x"); return f; }

    [TestMethod]
    public void the_three_folders_are_emptied_and_nothing_beside_them()
    {
        string u = temp(), outside = put(temp(), "keep.txt");
        put(u, "Chats", "A-contact-of-an-older-account", "0", "17.ixi"); put(u, "Chats", "A.threads.json"); put(u, "Voice", "voice-1.ogg"); put(u, "AppsStorage", "com.example.app", "main");
        Directory.CreateSymbolicLink(Path.Combine(u, "Voice", "link"), Path.GetDirectoryName(outside)!);
        string[] stay = { put(u, "wallet.ixi"), put(u, "Downloads", "a.pdf"), put(u, "Apps", "com.example.app", "appinfo.spixi"), put(u, "Chats2", "a"), put(u, "Acc", "A", "account.ixi"), outside };
        var failed = new List<string>();
        WipeRest.accountFolders(u, () => { }, failed.Add);
        foreach (string name in new[] { "Chats", "Voice", "AppsStorage" }) Assert.IsTrue(Directory.Exists(Path.Combine(u, name)) && !Directory.EnumerateFileSystemEntries(Path.Combine(u, name)).Any(), name + " is there and empty");
        foreach (string f in stay) Assert.IsTrue(File.Exists(f), "not one of the three: " + f);
        WipeRest.accountFolders(u, () => { }, failed.Add); WipeRest.accountFolders(Path.Combine(u, "none"), () => { }, failed.Add);
        Assert.AreEqual(0, failed.Count, "an empty folder and no folder are no failure");
    }

    [TestMethod]
    public void one_folder_that_fails_stops_no_other_one()
    {
        string u = temp();
        put(u, "Chats", "A", "0", "17.ixi"); put(u, "Chats", "B", "0", "17.ixi"); string? held = null; string voice = put(u, "Voice", "voice-1.ogg"), app = put(u, "AppsStorage", "x", "main");
        var failed = new List<string>();
        WipeRest.beforeDelete = path => { held ??= path; if (path == held) throw new IOException("held: " + path); };
        try { WipeRest.accountFolders(u, () => { }, failed.Add); } finally { WipeRest.beforeDelete = null; }
        Assert.AreEqual(held, Directory.GetFileSystemEntries(Path.Combine(u, "Chats")).Single(), "the first one is held, the next one goes");
        Assert.IsTrue(!File.Exists(voice) && !File.Exists(app));
        Assert.AreEqual("IOException", string.Join(" ", failed), "the type only: a path can hold an address");
        failed.Clear(); WipeRest.accountFolders(u, () => throw new InvalidOperationException(), failed.Add);
        Assert.IsTrue(!Directory.Exists(held) && failed.Count == 2, "the folders go also when the memory part throws");
    }

    [TestMethod]
    public void what_a_mini_app_stored_is_gone_from_memory_and_is_not_written_again()
    {
        string u = temp(), file = Path.Combine(u, "AppsStorage", "com.example.app", "main");
        var s = new MiniAppStorage(u);
        try
        {
            s.setStorageData("com.example.app", "main", "k", new byte[] { 1 });
            for (int i = 0; i < 100 && !File.Exists(file); i++) Thread.Sleep(50);
            Assert.IsTrue(File.Exists(file), "the write loop wrote it");
            s.setStorageData("com.example.app", "main", "k", new byte[] { 2 });   // this one waits for the loop
            WipeRest.beforeDelete = _ => Assert.AreEqual(1, s.getStorageData("com.example.app", "main", "k")![0], "what waited is gone; a reader in the middle of it takes the file into memory again");
            var failed = new List<string>();
            try { WipeRest.accountFolders(u, s.forget, failed.Add); } finally { WipeRest.beforeDelete = null; }
            Assert.AreEqual(0, failed.Count);
            Assert.IsTrue(s.getStorageData("com.example.app", "main", "k") == null, "nothing in memory: an app that is installed again starts empty");
            Thread.Sleep(2500);
            Assert.IsFalse(File.Exists(file), "and the loop puts nothing back");
            typeof(MiniAppStorage).GetMethod("writeStorageData", System.Reflection.BindingFlags.NonPublic | System.Reflection.BindingFlags.Instance)!.Invoke(s, new object[] { "com.example.app", "main" });
            Assert.IsFalse(File.Exists(file), "also not a write that the loop had begun to ask for");
            s.setStorageData("com.example.app", "main", "k", new byte[] { 3 });
            for (int i = 0; i < 100 && !File.Exists(file); i++) Thread.Sleep(50);
            Assert.IsTrue(File.Exists(file), "the next account can store");
        }
        finally { s.running = false; }
    }
}
