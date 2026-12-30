// The photo in full screen and the album that keeps its size, C# side, EXECUTED: SingleChatPage.Photos.cs (which message a request takes, the one answer),
// S11MediaRules.parsePhotoIds / copyInto, SPhotoGroups.staged, AlbumGeoFlags. The platforms are stubs (StubsPhotoView.cs); a real gallery, a real
// folder window and a real share window are cards of docs/walk-bub2.md.
using System;
using System.IO;
using System.Linq;
using IXICore.Streaming;
using Microsoft.Maui.Storage;
using Microsoft.VisualStudio.TestTools.UnitTesting;
using Spixi;
using SPIXI;
using SPIXI.Meta;

[TestClass]
public class PhotoViewTests
{
    private static FriendMessage file(byte id, string name, bool completed = true, FriendMessageType type = FriendMessageType.fileHeader)
        => new FriendMessage { id = new[] { id }, type = type, message = "u" + id + ":" + name + ":5", completed = completed };

    /** A chat with three photos (01 a.jpg, 02 b.jpg, 03 c.jpg), a file that is no photo (04), a photo that is not loaded (05), a text (06); 07 stands in another channel. */
    private static SingleChatPage page()
    {
        Friend f = new Friend();
        f.getMessages(0)!.AddRange(new[] { file(1, "a.jpg"), file(2, "b.jpg"), file(3, "c.jpg"), file(4, "d.pdf"), file(5, "e.jpg", false), file(6, "f.jpg", true, FriendMessageType.standard) });
        f.getMessages(1)!.Add(file(7, "g.jpg"));
        SharedItems.gone.Clear(); SFileOperations.took.Clear(); SFileOperations.one = () => "ok"; SFileOperations.many = n => (n, 0);
        return new SingleChatPage(f);
    }
    private static string run(SingleChatPage p, string verb) { p.pushes.Clear(); SFileOperations.took.Clear(); p.photos(verb); return string.Join(";", SFileOperations.took) + " > " + string.Join(";", p.pushes); }

    [TestMethod]
    public void all_photos_get_one_answer_with_the_number_that_did_not_work()
    {
        SingleChatPage p = page();
        Assert.AreEqual("all a.jpg b.jpg c.jpg > photosDone(save|3|0)", run(p, "ixian:savePhotos:01,02,03"));
        SharedItems.gone.Add("b.jpg");
        Assert.AreEqual("all a.jpg c.jpg > photosDone(save|2|1)", run(p, "ixian:savePhotos:01,02,03"), "a photo that is gone counts, the others are saved");
        SFileOperations.many = n => (n - 1, 1);
        Assert.AreEqual("all a.jpg c.jpg > photosDone(save|1|2)", run(p, "ixian:savePhotos:01,02,03"));
        SFileOperations.many = n => (0, 0);
        Assert.AreEqual("all a.jpg c.jpg > ", run(p, "ixian:savePhotos:01,02,03"), "a cancel says nothing");
        SFileOperations.many = n => throw new IOException("a path");
        Assert.AreEqual("all a.jpg c.jpg > photosDone(save|0|3)", run(p, "ixian:savePhotos:01,02,03"), "a platform that throws is told");
        SharedItems.gone.UnionWith(new[] { "a.jpg", "c.jpg" });
        Assert.AreEqual(" > photosDone(save|0|3)", run(p, "ixian:savePhotos:01,02,03"), "nothing left: no window opens");
    }

    [TestMethod]
    public void share_speaks_only_when_it_did_not_work()
    {
        SingleChatPage p = page();
        Assert.AreEqual("share a.jpg > ", run(p, "ixian:sharePhotos:01"));
        SharedItems.gone.Add("a.jpg");
        Assert.AreEqual(" > photosDone(share|0|1)", run(p, "ixian:sharePhotos:01"));
        Assert.AreEqual("share b.jpg > photosDone(share|1|1)", run(p, "ixian:sharePhotos:01,02"));
    }

    [TestMethod]
    public void only_a_photo_of_the_shown_channel_that_is_on_this_device()
    {
        SingleChatPage p = page();
        foreach (string id in new[] { "04", "05", "06", "07", "08" }) Assert.AreEqual(" > photosDone(save|0|1)", run(p, "ixian:savePhotos:" + id), id);
        p.selectedChannel = 1;
        Assert.AreEqual("all g.jpg > photosDone(save|1|0)", run(p, "ixian:savePhotos:07"));
        Assert.AreEqual(" > photosDone(save|0|1)", run(p, "ixian:savePhotos:01"));
    }

    [TestMethod]
    public void ids_only_one_to_ten_different_ones()
    {
        SingleChatPage p = page();
        string ten = string.Join(",", Enumerable.Range(16, 10).Select(i => i.ToString("x2")));
        Assert.IsTrue(S11MediaRules.parsePhotoIds(ten, out string[] ids) && ids.Length == 10);
        foreach (string? bad in new[] { null, "", ",", "01,", ",01", "01,,02", "01,01", "0a,0A", "01;02", "01, 02", "../x", "C:\\x", "/own/a.jpg", "0", "zz", "01:02", ten + ",ff" })
        {
            Assert.IsFalse(S11MediaRules.parsePhotoIds(bad, out string[] none) || none.Length > 0, "refused: " + bad);
            Assert.AreEqual(" > photosDone(save|0|1)", run(p, "ixian:savePhotos:" + bad), "nothing is taken, and the page hears it: " + bad);
        }
        foreach (string other in new[] { "ixian:savePhoto:01", "ixian:savePhotos", "ixian:sharePhoto:01", "ixian:share", "x" }) Assert.IsFalse(p.photos(other), "not its verb: " + other);
    }

    [TestMethod]
    public void one_photo_the_gallery_speaks_and_a_window_does_not()
    {
        SingleChatPage p = page();
        string one(string outcome, string id = "01") { SFileOperations.one = () => outcome == "throw" ? throw new IOException("a path") : outcome; p.pushes.Clear(); SFileOperations.took.Clear(); p.savePhoto(id); return string.Join(";", SFileOperations.took) + " > " + string.Join(";", p.pushes); }
        Assert.AreEqual("save /own/a.jpg a.jpg > photosDone(save|1|0)", one("gallery"));
        foreach (string quiet in new[] { "ok", "cancel", "unknown" }) Assert.AreEqual("save /own/a.jpg a.jpg > ", one(quiet), quiet);
        foreach (string bad in new[] { "fail", "throw" }) Assert.AreEqual("save /own/a.jpg a.jpg > savePhotoFailed()", one(bad), bad);
        foreach (string id in new[] { "04", "05", "06", "07", "zz", "01,02" }) Assert.AreEqual(" > savePhotoFailed()", one("ok", id), id);
    }

    [TestMethod]
    public void a_copy_never_writes_over_a_file()
    {
        string root = Path.Combine(Path.GetTempPath(), "csh-photos-" + Guid.NewGuid().ToString("N")), to = Path.Combine(root, "to"), src = Path.Combine(root, "x.bin");
        Directory.CreateDirectory(to);
        try
        {
            File.WriteAllText(src, "new"); File.WriteAllText(Path.Combine(to, "a.jpg"), "old");
            for (int i = 0; i < 3; i++) S11MediaRules.copyInto(to, src, "a.jpg");
            S11MediaRules.copyInto(to, src, "../../b.jpg");
            Assert.AreEqual("a (2).jpg=new,a (3).jpg=new,a (4).jpg=new,a.jpg=old", string.Join(",", Directory.GetFiles(to, "a*").OrderBy(f => f, StringComparer.Ordinal).Select(f => Path.GetFileName(f) + "=" + File.ReadAllText(f))));
            Assert.AreEqual(5, Directory.GetFiles(to).Length, "the name of a sender names no folder");
            Assert.AreEqual(1, Directory.GetFiles(root).Length);
            bool threw = false;
            try { S11MediaRules.copyInto(to, Path.Combine(root, "none"), "z.jpg"); } catch (IOException) { threw = true; }
            Assert.IsTrue(threw && !File.Exists(Path.Combine(to, "z.jpg")), "no source: an error, and no empty file");
            if (OperatingSystem.IsLinux())   // a file that opens and cannot be read: a full disk or a stick that was pulled ends in the same place
            {
                threw = false;
                try { S11MediaRules.copyInto(to, "/proc/self/mem", "half.jpg"); } catch (IOException) { threw = true; }
                Assert.IsTrue(threw && !File.Exists(Path.Combine(to, "half.jpg")), "a copy that breaks leaves no half photo");
            }
        }
        finally { Directory.Delete(root, true); }
    }

    [TestMethod]
    public void the_first_push_of_a_photo_names_its_album()
    {
        const string group = "0123456789abcdef|0|4|";
        string seen = "", other = "", late;
        int stored = SPhotoGroups.staged("PeerPV", "aa01", group, () => { seen = SPhotoGroups.get("PeerPV", "aa01"); other = SPhotoGroups.get("PeerPV", "aa02") + SPhotoGroups.get("PeerQ", "aa01"); return 7; }, out bool read);
        late = SPhotoGroups.get("PeerPV", "aa01");
        Assert.AreEqual("7 True " + group + " [] []", stored + " " + read + " " + seen + " [" + other + "] [" + late + "]", "that row, on that thread, while Core runs; nothing is recorded");
        SPhotoGroups.staged("PeerPV", "aa01", group, () => 0, out read);
        Assert.IsFalse(read, "nobody drew it: the row goes to the page again");
        string elsewhere = "x";
        SPhotoGroups.staged("PeerPV", "aa01", group, () => { var t = new System.Threading.Thread(() => elsewhere = SPhotoGroups.get("PeerPV", "aa01")); t.Start(); t.Join(); return 0; }, out read);
        Assert.AreEqual(" False", elsewhere + " " + read, "another thread sees nothing");
        foreach (string bad in new[] { "", "no group", "0123456789abcdef|4|4|", "0123456789abcdef|0|99|" }) { SPhotoGroups.staged("PeerPV", "aa01", bad, () => { seen = SPhotoGroups.get("PeerPV", "aa01"); return 0; }, out read); Assert.AreEqual(" False", seen + " " + read, "refused: " + bad); }
        try { SPhotoGroups.staged<int>("PeerPV", "aa01", group, () => throw new IOException(), out read); } catch (IOException) { }
        Assert.AreEqual("", SPhotoGroups.get("PeerPV", "aa01"), "an error of Core leaves nothing behind");
    }

    [TestMethod]
    public void the_switch_and_its_row()
    {
        string[] keys = { "devMode", "flagD2AlbumGeo", "flagAvatarHeal" };
        try
        {
            foreach ((bool dev, int? stored, bool on) in new[] { (false, (int?)null, true), (false, 0, true), (true, 0, false), (true, 1, true), (true, (int?)null, true) })
            {
                foreach (string k in keys) Preferences.Default.Remove(k);
                Preferences.Default.Set("devMode", dev); if (stored != null) Preferences.Default.Set("flagD2AlbumGeo", stored.Value);
                AlbumGeoFlags.read(); Assert.AreEqual(on, AlbumGeoFlags.On, dev + " " + stored);
            }
            Preferences.Default.Set("flagD2AlbumGeo", 0); AlbumGeoFlags.read();
            string seen = "x";
            SPhotoGroups.staged("PeerPV", "aa01", "0123456789abcdef|0|4|", () => { seen = SPhotoGroups.get("PeerPV", "aa01"); return 0; }, out bool read);
            Assert.AreEqual(" False", seen + " " + read, "off: the row goes to the page twice, as before");
        }
        finally { foreach (string k in keys) Preferences.Default.Remove(k); AlbumGeoFlags.read(); }
        Assert.AreEqual("albumgeo:flagD2AlbumGeo", SwitchRowRules.Rows[19].Name + ":" + SwitchRowRules.Rows[19].Key, "the twentieth Developer row");
    }
}
