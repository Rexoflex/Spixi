// clean8 backup run: one list of steps per process. Each step sets what the stand-ins answer, sends the word through ONE of the two real callers, and
// prints what the user gets: the native alerts, the pushes to the page, the stored date.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Threading;
using IXICore;
using IXICore.Meta;
using IXICore.Storage;
using IXICore.Streaming;
using Microsoft.Maui.Controls;
using SPIXI;
using SPIXI.Meta;

static class P
{
    const string Pass = "old-password-1";
    static string dir;
    static string at(params string[] p) => Path.Combine(new[] { dir }.Concat(p).ToArray());
    static void put(string f, string t) { Directory.CreateDirectory(Path.GetDirectoryName(f)); File.WriteAllText(f, t); }
    static int pushes() { lock (UI.log) return UI.log.Count(x => x == "setLastBackup"); }
    static string date() { long d = BackupPage.lastBackupTimestamp(); return d == 0 ? "none" : "now"; }

    static int Main(string[] a)
    {
        dir = a[1];
        Logging.setOptions(1, 0, false);
        Config.spixiUserFolder = dir;
        Directory.CreateDirectory(dir);
        Microsoft.Maui.Storage.Preferences.Default.open(dir + ".prefs");
        IxianHandler.localStorage = new LocalStorage(dir, null);
        FriendList.init(dir, true);
        if (a[0] == "setup")   // an account with two contacts, an account file and an avatar
        {
            if (!Node.generateWallet(Pass)) throw new Exception("no wallet");
            for (int i = 0; i < 2; i++) put(at("Acc", "c" + i, "account.ixi"), "contact-" + i);
            put(at("account.ixi"), "the-account");
            put(at("html", "Avatars", "avatar.jpg"), "the-avatar");
            Environment.Exit(0);
        }
        if (!Node.loadWallet(Pass)) throw new Exception("the wallet does not open");
        Application.Current = new Spixi.App();
        bool settings = a[2] == "settings";
        object page = settings ? new SettingsCaller() : new BackupPage();
        foreach (string step in a[3].Split(','))
        {
            WalletPassStore.stored = step == "refusedNull" ? null : step == "refusedEmpty" ? "" : step == "refusedWrong" ? "wrong-password-9" : Pass;
            Spixi.SFileOperations.throws = step == "failShare";
            Spixi.SFileOperations.answer = step == "cancel" ? "cancel" : step == "notSaved" ? "fail" : step == "lost" ? "lost" : "ok";
            if (step == "failZip") File.Move(at("wallet.ixi"), at("wallet.ixi") + ".away");
            int alerts0, log0, pushes0 = pushes();
            lock (UI.log) { alerts0 = UI.alerts.Count; log0 = UI.log.Count; }
            if (settings) ((SettingsCaller)page).word();
            else page.GetType().GetMethod("onNavigating", BindingFlags.NonPublic | BindingFlags.Instance).Invoke(page, new object[] { page, new WebNavigatingEventArgs { Url = "ixian:backupAccount" } });
            for (int i = 0; i < 1000 && pushes() == pushes0; i++) Thread.Sleep(10);   // both callers end with the push of the date
            Thread.Sleep(step == "notSaved" || step == "lost" ? 900 : 60);             // the alert of a save that failed comes from the root page, after its own wait
            if (step == "failZip") File.Move(at("wallet.ixi") + ".away", at("wallet.ixi"));
            lock (UI.log) Console.WriteLine("STEP " + step + " | alerts: " + string.Join(" ## ", UI.alerts.Skip(alerts0).DefaultIfEmpty("none")) + " | pushes: " + string.Join(" ", UI.log.Skip(log0).DefaultIfEmpty("none")) + " | date=" + date());
        }
        Environment.Exit(0);
        return 0;
    }
}
