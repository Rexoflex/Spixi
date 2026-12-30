// Stand-ins for Android, MAUI and the parts of Spixi and Ixian-Core that SPushService.cs names. A row on the shade is a line in Shade.rows.
using System.Collections.Concurrent;
#pragma warning disable CS8618
public static class Shade { public static readonly ConcurrentQueue<int> rows = new(); public static int opened; public static readonly ConcurrentQueue<string> texts = new(); }
/* What outlives a process: one folder. `account` ways give it with --disk and run one process after the other on it. */
public static class Disk
{
    public static string dir = Directory.CreateTempSubdirectory("pushrun-disk-").FullName; static readonly object at = new();
    public static string? read(string f) { lock (at) { try { return File.ReadAllText(Path.Combine(dir, f)); } catch (IOException) { return null; } } }
    public static void write(string f, string t) { lock (at) { string to = Path.Combine(dir, f); File.WriteAllText(to + ".tmp", t); File.Move(to + ".tmp", to, true); } }   // whole or not at all, as Android's preferences
}
/* The system's own permission, and our page. */
public static class Phone { public static bool granted { get => Disk.read("granted") != "no"; set => Disk.write("granted", value ? "yes" : "no"); } public static volatile bool focus = true, says = true; public static int asked; }
namespace Android.Content
{
    public enum FileCreationMode { Private } public interface ISharedPreferences { string? GetString(string k, string? d); }
    public class Context : ISharedPreferences { string store = ""; public object GetSystemService(string n) => new Android.App.NotificationManager(); public void StartActivity(Intent i) => Shade.opened++; public ISharedPreferences? GetSharedPreferences(string n, FileCreationMode m) => new Context { store = n }; public string? GetString(string k, string? d) => Disk.read(store + "." + k) ?? d; }
    [Flags] public enum ActivityFlags { NewTask = 1, ClearTop = 2, SingleTop = 4 }
    public class Intent { public Intent(Context c, Type t) { } public void SetAction(string a) { } public void PutExtra(string k, string v) { } public void SetFlags(ActivityFlags f) { } }
}
namespace Android.Runtime { public class RegisterAttribute : Attribute { public RegisterAttribute(string n) { } } public class PreserveAttribute : Attribute { public bool AllMembers; } }
namespace Android.Graphics { }
namespace Android.Util { public static class Log { public static void Error(string t, string m) { } } }
namespace Android.OS { public enum BuildVersionCodes { M = 23, O = 26 } public static class Build { public static class VERSION { public static BuildVersionCodes SdkInt = (BuildVersionCodes)34; } } }
namespace Android.App
{
    public static class Application { public static Android.Content.Context Context = new(); }
    public class Notification { } public class StatusBarNotification { public string Tag; public int Id; }
    public class NotificationManager
    {
        public StatusBarNotification[] GetActiveNotifications() => Array.Empty<StatusBarNotification>(); public void Cancel(int i) { } public void Cancel(string t, int i) { } public void CancelAll() { }
        public void Notify(int i, Notification n) => Shade.rows.Enqueue(i); public void Notify(string t, int i, Notification n) => Shade.rows.Enqueue(i); public void CreateNotificationChannelGroup(NotificationChannelGroup g) { } public void CreateNotificationChannel(NotificationChannel c) { }
    }
    public class NotificationChannelGroup { public NotificationChannelGroup(string a, string b) { } } public enum NotificationImportance { High } [Flags] public enum NotificationDefaults { Sound = 1, Vibrate = 2 }
    public class NotificationChannel { public string Description, Group; public NotificationChannel(string i, Java.Lang.String n, NotificationImportance p) { } public void EnableVibration(bool b) { } }
    [Flags] public enum PendingIntentFlags { Immutable = 1 } public class PendingIntent { public static PendingIntent GetActivity(Android.Content.Context c, int i, Android.Content.Intent n, PendingIntentFlags f) => new(); }
}
namespace AndroidX.Core.App
{
    public class NotificationManagerCompat { public static NotificationManagerCompat From(Android.Content.Context c) => new(); public void Cancel(int i) { } public void Cancel(string t, int i) { } public void CancelAll() => Shade.rows.Clear(); }
    public static class NotificationCompat
    {
        public const int PriorityMax = 2, PriorityHigh = 1; public const string CategoryCall = "call";
        public class Builder
        {
            public Builder(Android.Content.Context c, string ch) { } public Builder SetContentIntent(Android.App.PendingIntent p) => this; public Builder SetContentTitle(string s) => this; public Builder SetContentText(string s) { Shade.texts.Enqueue(s); return this; } public Builder SetPriority(int p) => this; public Builder SetSmallIcon(int i) => this;
            public Builder SetColor(int c) => this; public Builder SetAutoCancel(bool b) => this; public Builder SetCategory(string s) => this; public Builder SetDefaults(int d) => this; public Builder SetSilent(bool b) => this; public Builder SetGroup(string s) => this; public Builder SetSubText(string s) => this; public Builder SetNumber(int n) => this; public Android.App.Notification Build() => new();
        }
    }
}
namespace Microsoft.Maui.Networking { public enum NetworkAccess { None, Internet } public class Connectivity { public static Connectivity Current = new(); public NetworkAccess NetworkAccess = NetworkAccess.None; public event EventHandler<EventArgs>? ConnectivityChanged; public void change() => ConnectivityChanged?.Invoke(this, EventArgs.Empty); } }
namespace Microsoft.Maui.ApplicationModel
{
    public enum PermissionStatus { Denied, Granted } public class Page { public bool HasWindowFocus => Phone.focus; }
    public static class Permissions
    {
        public class PostNotifications { }
        public static Task<PermissionStatus> CheckStatusAsync<T>() => Task.FromResult(Phone.granted ? PermissionStatus.Granted : PermissionStatus.Denied);
        public static async Task<PermissionStatus> RequestAsync<T>() { Native.note("ask"); Phone.asked++; if (!Phone.focus) return PermissionStatus.Denied; await Task.Delay(20); if (Phone.says) Native.permission(true); return Phone.granted ? PermissionStatus.Granted : PermissionStatus.Denied; }
    }
    public static class MainThread { public static Task<T> InvokeOnMainThreadAsync<T>(Func<Task<T>> f) => f(); }
    public class ActivityStateManager { public static ActivityStateManager Default = new(); public Page? GetCurrentActivity() => new(); }
}
namespace Microsoft.Maui.Storage
{
    public class Preferences
    {
        public static Preferences Default = new(); public static bool broken;   // broken: a read throws, as a store that cannot be read does
        static Dictionary<string, string> all() => (Disk.read("prefs") ?? "").Split('\n').Where(l => l.Contains('=')).ToDictionary(l => l[..l.IndexOf('=')], l => l[(l.IndexOf('=') + 1)..]);
        static void put(Dictionary<string, string> d) => Disk.write("prefs", string.Join("\n", d.Select(p => p.Key + "=" + p.Value)));
        public T Get<T>(string k, T d) { if (broken) throw new IOException("prefs"); lock (Default) return all().TryGetValue(k, out var v) ? (T)Convert.ChangeType(v, typeof(T)) : d; }
        public void Set<T>(string k, T v) { lock (Default) { var a = all(); a[k] = "" + v; put(a); } } public void Remove(string k) { lock (Default) { var a = all(); a.Remove(k); put(a); } } public void Clear() { lock (Default) Disk.write("prefs", ""); }
    }
}
namespace Force.Crc32 { public static class Crc32Algorithm { public static uint Compute(byte[] b) => (uint)b.Sum(x => x * 31); } }
namespace IXICore
{
    public class Address { string a; public byte[] addressNoChecksum => System.Text.Encoding.UTF8.GetBytes(a); public Address(string s) { if (s.StartsWith('!')) throw new Exception("Invalid address was specified " + s); a = s; } public override string ToString() => a; }
    public static class IxianHandler { public static List<object> wallets = new(); }
}
namespace IXICore.Meta
{
    public static class Logging
    {
        public static readonly ConcurrentQueue<string> lines = new(); static void add(string f, object[] a) => lines.Enqueue(a.Length > 0 ? string.Format(f, a) : f);
        public static void info(string f, params object[] a) => add(f, a); public static void warn(string f, params object[] a) => add(f, a); public static void error(string f, params object[] a) => add(f, a);
    }
}
namespace IXICore.Streaming { public enum FriendType { Normal, Group } public class BotInfo { public bool sendNotification; } public class MetaData { public BotInfo? botInfo; } public class Friend { public string? nickname; public bool bot; public FriendType type; public MetaData? metaData; public Address? walletAddress; } public static class FriendList { public static bool contactsLoaded = true; public static Friend? getFriend(Address a) => new Friend { walletAddress = a }; } }
namespace IXICore.Streaming { public static class OfflinePushMessages { public static ulong receivedOfflineMessages; public static bool fetchPushMessages(bool a, bool b) => false; } }
namespace Spixi { public class MainActivity { } public static class Resource { public static class Drawable { public const int ic_stat_spixi = 1; } } }
namespace SPIXI.Lang { public static class SpixiLocalization { public static string? _SL(string k) => null; } }
namespace SPIXI.Meta
{
    public static class Config { public static string oneSignalAppId = "af20710d-7d68-4038-94a4-2896f3029263"; public static string spixiUserFolder => Disk.dir; public const string walletFile = "wallet.ixi"; }
    public static class SRequestIgnore { public static bool contains(string a) => false; }
    public static class Node { public static bool isRunning; public static object pushFetchLock = new(); public const int PUSH_FETCH_TRY_MS = 0; }
}
namespace SPIXI
{
    public static class FileRowRules { public static string sanitizeMemberName(string? n) => n ?? ""; public static string memberNameForNotification(string n) => n; }
    public static class PushRowFlags { public static bool On; } public static class Utils { public static string logSafe(string? s) => s ?? ""; } public static class P1Perf { public static bool enabled; }
    public static class PushFetchProbe { public static void begin() { } public static void line(string a, bool b, ulong c) { } }
    public class CoreMessageWriter { public static CoreMessageWriter instance = new(); public static CoreMessageWriter arrivals = instance; public void afterPushBatch(CoreMessageWriter w) { } }
}
