// revfix3 flow run: one mode per process. The faults come from fault.so (flow-run.mjs starts this with LD_PRELOAD).
using System;
using System.Collections.Generic;
using System.Diagnostics;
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
    const string OldDate = "1700000000";
    static string date() { long d = BackupPage.lastBackupTimestamp(); return d == 0 ? "none" : d.ToString() == OldDate ? "old" : "now"; }   // what the Backup row and the reminder read
    const string Old = "old-password-1", New = "new-password-2", Bak = "backup-password-3";
    static string dir;
    static string at(params string[] p) => Path.Combine(new[] { dir }.Concat(p).ToArray());
    static string text(string f) => File.Exists(f) ? File.ReadAllText(f) : null;
    static void put(string f, string t) { Directory.CreateDirectory(Path.GetDirectoryName(f)); File.WriteAllText(f, t); }
    static void send(object page, string url)
    {
        page.GetType().GetMethod("onNavigating", BindingFlags.NonPublic | BindingFlags.Instance).Invoke(page, new object[] { page, new WebNavigatingEventArgs { Url = url } });
    }
    static void quiet() { for (int i = 0; i < 600; i++) { lock (UI.log) if (UI.log.Contains("home") || UI.log.Contains("removeLoadingOverlay")) break; Thread.Sleep(20); } Thread.Sleep(20); }
    static void arm(bool on) { if (on) File.WriteAllText(dir + ".armed", ""); else File.Delete(dir + ".armed"); }

    static void account(string who, string pass, int contacts)
    {
        if (!Node.generateWallet(pass)) throw new Exception("no wallet");
        for (int i = 0; i < contacts; i++) put(at("Acc", who + i, "account.ixi"), who + "-contact-" + i);
        put(at("account.ixi"), who + "-account");
        put(at("html", "Avatars", "avatar.jpg"), who + "-avatar");
        WalletPassStore.stored = pass;
    }
    static void noBak() { foreach (string f in Directory.GetFiles(dir, "*.bak")) File.Delete(f); }   // the run must not lean on Core's side copy
    static void leave() { IxianHandler.wallets.Clear(); IxianHandler.balances.Clear(); }

    // the state in words: which wallet, whose contacts, account file and avatar are in place
    static string who()
    {
        string acc = Directory.Exists(at("Acc")) ? string.Join(",", Directory.GetDirectories(at("Acc")).Select(Path.GetFileName).OrderBy(x => x)) : "none";
        return "acc=" + acc + " account=" + (text(at("account.ixi")) is string t ? (t.Contains("-account") ? t : "new") : "none") + " avatar=" + (text(at("html", "Avatars", "avatar.jpg")) ?? "none");
    }
    static bool opens(string f, string p) { try { return File.Exists(f) && new WalletStorage(f).verifyWallet(f, p); } catch (Exception) { return false; } }

    static long check() { var w = Stopwatch.StartNew(); for (int i = 0; i < 10; i++) opens(at("wallet.ixi"), New); return w.ElapsedMilliseconds / 10; }

    static int Main(string[] a)
    {
        dir = a[1];
        Logging.setOptions(1, 0, false);
        Config.spixiUserFolder = dir;
        Directory.CreateDirectory(dir);
        Microsoft.Maui.Storage.Preferences.Default.open(dir + ".prefs");
        IxianHandler.localStorage = new LocalStorage(dir, null);
        FriendList.init(dir, true);
        switch (a[0])
        {
            case "setup":   // an old account (3 contacts) and, beside the folder, a backup of another account and a bare wallet file
            {
                account("bak", Bak, 2);
                if (BackupPage.backupAccount().Result != BackupPage.BackupResult.Made) throw new Exception("no backup");
                File.WriteAllBytes(dir + ".backup", Spixi.SFileOperations.shared);
                File.Copy(at("wallet.ixi"), dir + ".bare", true);
                leave(); Directory.Delete(at("Acc"), true); foreach (string f in Directory.GetFiles(dir)) File.Delete(f);
                account("old", Old, 3); noBak();
                foreach (string n in new[] { "0", "1", "2" }) Directory.Move(at("Acc", "old" + n), at("Acc", "same" + n));   // an earlier backup of the SAME account: the same wallet bytes, other things
                put(at("account.ixi"), "same-account"); put(at("html", "Avatars", "avatar.jpg"), "same-avatar");
                if (BackupPage.backupAccount().Result != BackupPage.BackupResult.Made) throw new Exception("no second backup");
                File.WriteAllBytes(dir + ".same", Spixi.SFileOperations.shared);
                foreach (string n in new[] { "0", "1", "2" }) Directory.Move(at("Acc", "same" + n), at("Acc", "old" + n));
                put(at("account.ixi"), "old-account"); put(at("html", "Avatars", "avatar.jpg"), "old-avatar");
                File.Copy(at("wallet.ixi"), dir + ".oldwallet", true);
                Microsoft.Maui.Storage.Preferences.Default.Set("lastBackupTimestamp", OldDate); BackupPage.lastBackupTimestamp();   // the old account has a backup from an older version of the app
                return 0;
            }
            case "create": case "restore": case "bare":
            {
                if (a.Contains("no")) UI.answer = () => false;
                if (a.Contains("olddate")) Microsoft.Maui.Storage.Preferences.Default.Set("lastBackupTimestamp", OldDate);   // never read by this version with a wallet open
                if (a.Contains("nofile")) { foreach (string f in Directory.GetFiles(dir, "wallet.ixi*")) File.Delete(f); Directory.Delete(at("Acc"), true); }   // the wallet file of the account is gone
                if (a.Contains("late")) UI.answer = () => { Node.loadWallet(Old); return true; };   // a wallet is loaded while the question stands
                var page = new LaunchPage(File.Exists(at("wallet.ixi")) ? "retry" : "welcome");
                if (a[0] == "create")
                {
                    Spixi.SFilePicker.next = System.Text.Encoding.ASCII.GetBytes("new-avatar");
                    page.onChangeAvatarAsync(null, null).Wait();
                    arm(true); send(page, "ixian:create:nick:" + New); quiet();
                }
                else
                {
                    Spixi.SFilePicker.next = File.ReadAllBytes(dir + (a[0] == "bare" ? ".bare" : a.Contains("same") ? ".same" : ".backup"));
                    send(page, "ixian:selectfile");
                    if (a.Contains("wrong")) { send(page, "ixian:restore:wrong-password-9"); quiet(); }
                    else { arm(true); send(page, "ixian:restore:" + (a.Contains("same") ? Old : Bak)); quiet(); }
                }
                if (a.Contains("twice") && !UI.log.Contains("home"))   // the user tries again in the same page, while a file can still be held
                {
                    UI.clear(); send(page, a[0] == "create" ? "ixian:create:nick:" + New : "ixian:restore:" + (a.Contains("same") ? Old : Bak)); quiet();
                }
                arm(false);
                if (a.Contains("unlock") && !UI.log.Contains("home"))   // the fault is over; the user goes back and unlocks, in the same page
                {
                    UI.clear(); send(page, "ixian:proceed:" + Old); Console.WriteLine("RESULT unlocked=" + UI.log.Contains("home"));
                }
                break;
            }
            case "pass":
            {
                if (!Node.loadWallet(Old)) throw new Exception("old does not open");
                noBak();
                WalletPassStore.stored = Old;
                const string D = "--1ec4ce59e0535704d4--";
                var form = new EncryptionPassword();
                arm(true); var w = Stopwatch.StartNew(); send(form, "ixian:changepass:" + D + Old + D + New); w.Stop(); arm(false);
                Console.WriteLine("RESULT changed=" + (WalletPassStore.stored == New) + " memOld=" + IxianHandler.getWalletStorage().isValidPassword(Old) + " memNew=" + IxianHandler.getWalletStorage().isValidPassword(New) + " fileOld=" + opens(at("wallet.ixi"), Old) + " fileNew=" + opens(at("wallet.ixi"), New) + " side=" + File.Exists(at("wallet.ixi.before-change")) + " ms=" + w.ElapsedMilliseconds + " oneCheckMs=" + check());
                foreach (string x in UI.alerts) Console.WriteLine("ALERT " + x);
                return 0;
            }
            case "start":   // the next start of the app: which passwords open the account, and whose things are in place
            {
                string view = File.Exists(at("wallet.ixi")) ? "retry" : "welcome", opened = "none";
                var page = new LaunchPage(view);
                foreach (string p in a.Skip(2))
                {
                    UI.clear(); send(page, "ixian:proceed:" + p);
                    if (UI.log.Contains("home")) { opened = p; break; }
                }
                Console.WriteLine("RESULT view=" + view + " opened=" + opened + " " + who() + " side=" + File.Exists(at("wallet.ixi.before-change")) + " date=" + date());
                break;
            }
            case "backup":
            {
                if (!Node.loadWallet(Old)) throw new Exception("old does not open");
                WalletPassStore.stored = Old;
                if (a.Contains("noacc")) Directory.Delete(at("Acc"), true);
                Spixi.SFileOperations.throws = a.Contains("throws");
                if (a.Contains("no")) UI.answer = () => false;
                foreach (string w in new[] { "ok", "cancel", "fail", "lost" }) if (a.Contains(w)) Spixi.SFileOperations.answer = w;
                var lockApp = new Spixi.App(); Application.Current = lockApp;
                if (a.Contains("locked")) { lockApp.isAppLockActive = true; Spixi.SFileOperations.shown = () => { }; }
                if (a.Contains("other")) Spixi.SFileOperations.shown = () => { leave(); foreach (string f in Directory.GetFiles(dir, "wallet.ixi*")) File.Delete(f); Node.generateWallet(New); };   // another account is made while the picker is open
                BackupPage.BackupResult word = BackupPage.backupAccount().Result; bool r = word == BackupPage.BackupResult.Made;
                if (!r) BackupPage.alertBackupNotMade(new LaunchPage(), word);
                if (!a.Contains("other")) BackupPage.backupWallet().Wait();
                if (a.Contains("locked")) { Console.WriteLine("RESULT underLock=" + UI.alerts.Count); lockApp.isAppLockActive = false; SConfirm.isOpen = true; Thread.Sleep(1200); Console.WriteLine("RESULT underQuestion=" + UI.alerts.Count); SConfirm.isOpen = false; Thread.Sleep(1200); }
                Console.WriteLine("RESULT ok=" + r + " date=" + date());
                break;
            }
        }
        byte[] was = File.ReadAllBytes(dir + ".oldwallet");
        var whole = Directory.GetFiles(dir, "*", SearchOption.AllDirectories).Where(f => File.ReadAllBytes(f).AsSpan().SequenceEqual(was)).Select(f => f.Substring(dir.Length + 1)).OrderBy(x => x);
        if (a[0] != "start") Console.WriteLine("RESULT " + who() + " wallet=" + (opens(at("wallet.ixi"), Old) ? "old" : opens(at("wallet.ixi"), New) ? "new" : opens(at("wallet.ixi"), Bak) ? "bak" : "none"));
        Console.WriteLine("OLDWALLET " + string.Join(" ", whole.Select(x => System.Text.RegularExpressions.Regex.Replace(x, "[0-9]{8}-[0-9]{6}", "STAMP"))));
        foreach (string x in UI.alerts) Console.WriteLine("ALERT " + x);
        lock (UI.log) Console.WriteLine("UI " + string.Join(" ", UI.log));
        Environment.Exit(0);
        return 0;
    }
}
