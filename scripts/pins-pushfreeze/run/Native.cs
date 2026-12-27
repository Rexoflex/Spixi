// Stand-in for the NATIVE OneSignal SDK, in the shape that its .NET binding has: the real managed source of the package compiles against it.
// What waits is copied from OneSignalImp.kt of the native SDK, in its HARDER form (5.9.3, background threading on): InitWithContext returns at once; each getter of
// a service waits, without a limit, until the start is done AND until one of the two threads of the SDK's pool is free, also long after the start (the version in the
// package, 5.9.7, does not wait after the start); the setters of consent and the debug manager do not wait.
// The LIST of requests is copied from OperationRepo.kt, OperationModelStore.kt, PushSubscription.kt, PropertiesModelStoreListener.kt and HttpClient.kt of 5.9.7: one
// list on the disk, sent one after the other; a request goes out only with consent and a line, and leaves the list when the server has answered; a tag that has
// the value already and an opt-out of a phone that is out make no request; an opt-in always makes one, and without the permission it opens the SDK's own screen.
using System.Collections.Concurrent;
#pragma warning disable CS8618
public static class Native
{
    public static readonly ConcurrentQueue<(string what, Thread by)> calls = new();
    public static readonly ManualResetEventSlim started = new(false), poolFree = new(true);   // poolFree is reset: two web requests of the SDK hold both threads
    public static bool failStart;
    public static volatile bool failed, asked;
    public static Com.OneSignal.Android.Notifications.INotificationLifecycleListener? display;
    public static Com.OneSignal.Android.Notifications.INotificationClickListener? click;
    public static int displays, clicks;
    public static void note(string what) => calls.Enqueue((what, Thread.CurrentThread));
    public static volatile bool line = true; public static bool required, given; public static int sent;
    public static Com.OneSignal.Android.Notifications.IPermissionObserver? permissionSeen; public static Com.OneSignal.Android.InAppMessages.IInAppMessageLifecycleListener? pages;
    const string List = "OneSignal.MODEL_STORE_operations"; static readonly object at = new(); static readonly List<string> list = new();
    public static string model(string k) => Disk.read("model." + k) ?? ""; static void model(string k, string v) => Disk.write("model." + k, v);
    public static string server(string k) => Disk.read("server." + k) ?? "";
    public static bool permission(bool yes) { if (Phone.granted == yes) return yes; Phone.granted = yes; if (asked) { ask("update-subscription", enabled()); permissionSeen?.OnNotificationPermissionChange(yes); } return yes; }
    public static bool optedIn => model("out") != "1" && Phone.granted;
    static string enabled() => optedIn ? "yes" : "no";
    public static void tag(string k, string? v) { if (model(k) == (v ?? "")) return; model(k, v ?? ""); ask(v == null ? "delete-tag" : "set-tag", v ?? ""); }
    public static void opt(bool into) { if (!into && model("out") == "1") return; model("out", into ? "0" : "1"); ask("update-subscription", enabled()); if (into && !Phone.granted) note("SDK-SCREEN"); }
    static void ask(string name, string v) { lock (at) { list.Add("{\"name\":\"" + name + "\",\"onesignalId\":\"u\",\"value\":\"" + v + "\"}"); save(); } }
    static void save() => Disk.write(List, "[" + string.Join(",", list) + "]");
    public static void begin()   // the SDK has started: its saved list first, then what is asked now
    {
        lock (at) { string old = Disk.read(List) ?? "[]"; list.AddRange(old[1..^1].Split("},", StringSplitOptions.RemoveEmptyEntries).Select(x => x.EndsWith('}') ? x : x + "}")); if (model("known") == "") { model("known", "1"); list.Add("{\"name\":\"login-user\",\"value\":\"" + enabled() + "\"}"); save(); } }
        if (model("consent") != "" && !givenHere) given = model("consent") == "1";
        new Thread(() => { while (true) { Thread.Sleep(30); string? op; lock (at) op = list.FirstOrDefault(); if (op == null || !line || (required && !given)) continue; Thread.Sleep(30); if (!line) continue;
            string v = op[(op.IndexOf("value\":\"") + 8)..^2]; sent++; Disk.write("server.sent", "" + (int.Parse("0" + server("sent")) + 1));
            if (op.Contains("tag")) Disk.write("server.tag", v); else Disk.write("server.enabled", v); lock (at) { list.RemoveAt(0); save(); } } }) { IsBackground = true }.Start();
    }
    static bool givenHere; public static void consent(bool v) { given = v; givenHere = true; model("consent", v ? "1" : "0"); }
    public static T service<T>(string what, T it)
    {
        if (!asked) throw new InvalidOperationException("Must call 'initWithContext' before use");
        if (failed) { note(what + "!"); throw new InvalidOperationException("Initialization failed"); }
        started.Wait(); poolFree.Wait();
        if (failed) throw new InvalidOperationException("Initialization failed");
        return it;
    }
}
namespace Java.Lang
{
    public class Object { public virtual int Ordinal() => 0; }
    public class String : Object { public string v; public String(string s) { v = s; } }
    public class Boolean : Object { bool v; public Boolean(bool b) { v = b; } public bool BooleanValue() => v; }
    public class Integer : Object { public Integer(int v) { } } public class Long : Object { public Long(long v) { } } public class Float : Object { public Float(float v) { } }
    public class Double : Object { public Double(double v) { } } public class Short : Object { public Short(short v) { } } public class Character : Object { public Character(char v) { } } public class Byte : Object { public Byte(sbyte v) { } }
}
namespace Java.Util { public class HashMap : Java.Lang.Object { public void Put(Java.Lang.Object? k, Java.Lang.Object? v) { } public void Put(string k, Java.Lang.Object? v) { } } public class ArrayList : Java.Lang.Object { public bool Add(Java.Lang.Object? o) => true; } }
namespace Java.Util.Functions { public interface IConsumer { void Accept(Java.Lang.Object? t); } }
namespace Org.Json { public class JSONObject { public Dictionary<string, string> d = new(); public string OptString(string k) => d.TryGetValue(k, out var v) ? v : ""; public string OptString(string k, string f) => d.TryGetValue(k, out var v) ? v : f; public bool Has(string k) => d.ContainsKey(k); public override string ToString() => "{" + string.Join(",", d.Select(p => "\"" + p.Key + "\":\"" + p.Value + "\"")) + "}"; } }
namespace Com.OneSignal.Android
{
    using Notifications; using User; using InAppMessages; using Location; using Session; using Debug;
    public static class OneSignal
    {
        static readonly Fake it = new();
        public static bool ConsentRequired { set { Native.note("ConsentRequired=" + value); Native.required = value; } }
        public static bool ConsentGiven { set { Native.note("ConsentGiven=" + value); Native.consent(value); } }
        public static bool InitWithContext(global::Android.Content.Context c, string appId)
        {
            Native.note("InitWithContext"); Native.asked = true; Native.failed = Native.failStart; Native.failStart = false; if (!Native.failed) Native.begin(); return true;
        }
        public static IUserManager User => Native.service<IUserManager>("User", it);
        public static INotificationsManager Notifications => Native.service<INotificationsManager>("Notifications", it);
        public static IInAppMessagesManager InAppMessages => Native.service<IInAppMessagesManager>("InAppMessages", it);
        public static ILocationManager Location => Native.service<ILocationManager>("Location", it);
        public static ISessionManager Session => Native.service<ISessionManager>("Session", it);
        public static IDebugManager Debug => it;
        public static void Login(string e, string? j) { } public static void Logout() { }
    }
    class Fake : IUserManager, INotificationsManager, IInAppMessagesManager, ILocationManager, ISessionManager, IDebugManager, User.Subscriptions.IPushSubscription
    {
        public LogLevel LogLevel { get; set => Native.note("LogLevel"); } = LogLevel.None; public LogLevel AlertLevel { get; set => Native.note("AlertLevel"); } = LogLevel.None;
        public string OnesignalId => ""; public string ExternalId => ""; public User.Subscriptions.IPushSubscription PushSubscription => this; public IDictionary<string, string> Tags => new Dictionary<string, string>();
        public void SetLanguage(string s) { } public void AddObserver(User.State.IUserStateObserver o) => Native.note("User.AddObserver");
        public void AddAlias(string a, string b) { } public void AddAliases(IDictionary<string, string> a) { } public void RemoveAlias(string a) { } public void RemoveAliases(ICollection<string> a) { }
        public void AddEmail(string a) { } public void RemoveEmail(string a) { } public void AddSms(string a) { } public void RemoveSms(string a) { }
        public void AddTag(string k, string v) { Native.note("AddTag " + k + "=" + v); Native.tag(k, v); }
        public void AddTags(IDictionary<string, string> a) { } public void RemoveTag(string a) { Native.note("RemoveTag " + a); Native.tag(a, null); } public void RemoveTags(ICollection<string> a) { } public void TrackEvent(string n, IDictionary<string, Java.Lang.Object> p) { }
        public string Token => "tok"; public bool OptedIn => Native.optedIn; public string Id => "1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c5d";
        public void AddObserver(User.Subscriptions.IPushSubscriptionObserver o) => Native.note("PushSubscription.AddObserver"); public void OptIn() { Native.note("OptIn"); Native.opt(true); } public void OptOut() { Native.note("OptOut"); Native.opt(false); }
        public bool Permission => Phone.granted; public void AddPermissionObserver(IPermissionObserver o) { Native.note("AddPermissionObserver"); Native.permissionSeen = o; }
        public void AddForegroundLifecycleListener(INotificationLifecycleListener l) { Native.note("AddForegroundLifecycleListener"); Native.display = l; Native.displays++; }
        public void AddClickListener(INotificationClickListener l) { Native.note("Notifications.AddClickListener"); Native.click = l; Native.clicks++; }
        public void RequestPermission(bool f, Continue c) { Native.note("SDK-SCREEN"); Task.Run(() => c.done(true)); }
        public void ClearAllNotifications() => Native.note("ClearAllNotifications");
        public bool Paused { get; set { Native.note("Paused=" + value); } } public void AddClickListener(IInAppMessageClickListener l) => Native.note("InAppMessages.AddClickListener"); public void AddLifecycleListener(IInAppMessageLifecycleListener l) { Native.note("InAppMessages.AddLifecycleListener"); Native.pages = l; }
        public void AddTrigger(string a, string b) { } public void AddTriggers(IDictionary<string, string> a) { } public void ClearTriggers() { } public void RemoveTrigger(string a) { } public void RemoveTriggers(ICollection<string> a) { }
        public bool Shared { get; set; } public void RequestPermission(Continue c) { } public void AddOutcome(string a) { } public void AddUniqueOutcome(string a) { } public void AddOutcomeWithValue(string a, float v) { }
    }
    public class ContinueResult : Java.Lang.Object { public bool IsSuccess; public Java.Lang.Object? Data; public Exception? Throwable; }
    public class Continue { Java.Util.Functions.IConsumer c; public static Continue With(Java.Util.Functions.IConsumer c) => new() { c = c }; public void done(bool v) => c.Accept(new ContinueResult { IsSuccess = true, Data = new Java.Lang.Boolean(v) }); }
}
namespace Com.OneSignal.Android.Common { public static class OneSignalWrapper { public static string SdkType { get; set; } public static string SdkVersion { get; set; } } }
namespace Com.OneSignal.Android.Debug { public class LogLevel { public static LogLevel None = new(), Fatal = new(), Error = new(), Warn = new(), Info = new(), Debug = new(), Verbose = new(); } public interface IDebugManager { LogLevel LogLevel { get; set; } LogLevel AlertLevel { get; set; } } }
namespace Com.OneSignal.Android.Session { public interface ISessionManager { void AddOutcome(string a); void AddUniqueOutcome(string a); void AddOutcomeWithValue(string a, float v); } }
namespace Com.OneSignal.Android.Location { public interface ILocationManager { bool Shared { get; set; } void RequestPermission(Continue c); } }
namespace Com.OneSignal.Android.User
{
    public interface IUserManager
    {
        string OnesignalId { get; } string ExternalId { get; } Subscriptions.IPushSubscription PushSubscription { get; } IDictionary<string, string> Tags { get; } void SetLanguage(string s); void AddObserver(State.IUserStateObserver o);
        void AddAlias(string a, string b); void AddAliases(IDictionary<string, string> a); void RemoveAlias(string a); void RemoveAliases(ICollection<string> a); void AddEmail(string a); void RemoveEmail(string a); void AddSms(string a); void RemoveSms(string a);
        void AddTag(string k, string v); void AddTags(IDictionary<string, string> a); void RemoveTag(string a); void RemoveTags(ICollection<string> a); void TrackEvent(string n, IDictionary<string, Java.Lang.Object> p);
    }
}
namespace Com.OneSignal.Android.User.State { public interface IUserStateObserver { void OnUserStateChange(UserChangedState state); } public class UserState { public string OnesignalId, ExternalId; } public class UserChangedState { public UserState Current; } }
namespace Com.OneSignal.Android.User.Subscriptions
{
    public interface IPushSubscription { string Token { get; } bool OptedIn { get; } string Id { get; } void AddObserver(IPushSubscriptionObserver o); void OptIn(); void OptOut(); }
    public interface IPushSubscriptionObserver { void OnPushSubscriptionChange(PushSubscriptionChangedState state); } public class PushSubscriptionState { public string Token, Id; public bool OptedIn; } public class PushSubscriptionChangedState { public PushSubscriptionState Previous, Current; }
}
namespace Com.OneSignal.Android.InAppMessages
{
    public interface IInAppMessage { string MessageId { get; } } public interface IInAppMessageClickResult { string ActionId { get; } string Url { get; } Java.Lang.Object UrlTarget { get; } bool ClosingMessage { get; } }
    public interface IInAppMessageClickEvent { IInAppMessage Message { get; } IInAppMessageClickResult Result { get; } } public interface IInAppMessageWillDisplayEvent { IInAppMessage Message { get; } } public interface IInAppMessageDidDisplayEvent { IInAppMessage Message { get; } }
    public interface IInAppMessageWillDismissEvent { IInAppMessage Message { get; } } public interface IInAppMessageDidDismissEvent { IInAppMessage Message { get; } }
    public interface IInAppMessageClickListener { void OnClick(IInAppMessageClickEvent e); }
    public interface IInAppMessageLifecycleListener { void OnWillDisplay(IInAppMessageWillDisplayEvent e); void OnDidDisplay(IInAppMessageDidDisplayEvent e); void OnWillDismiss(IInAppMessageWillDismissEvent e); void OnDidDismiss(IInAppMessageDidDismissEvent e); }
    public interface IInAppMessagesManager { bool Paused { get; set; } void AddClickListener(IInAppMessageClickListener l); void AddLifecycleListener(IInAppMessageLifecycleListener l); void AddTrigger(string a, string b); void AddTriggers(IDictionary<string, string> a); void ClearTriggers(); void RemoveTrigger(string a); void RemoveTriggers(ICollection<string> a); }
}
namespace Com.OneSignal.Android.Notifications
{
    public interface IActionButton { string Id { get; } string Text { get; } string Icon { get; } }
    public class BackgroundImageLayout { public string Image, TitleTextColor, BodyTextColor; }
    public interface INotification
    {
        string Title => ""; string Body => ""; string Sound => ""; string LaunchURL => ""; IList<IActionButton>? ActionButtons => null; Org.Json.JSONObject? AdditionalData { get; } string NotificationId { get; } IList<INotification>? GroupedNotifications => null; BackgroundImageLayout? BackgroundImageLayout => null;
        string GroupKey => ""; string GroupMessage => ""; string LedColor => ""; int Priority => 0; string SmallIcon => ""; string LargeIcon => ""; string BigPicture => ""; string CollapseId => ""; string FromProjectNumber => ""; string SmallIconAccentColor => ""; int LockScreenVisibility => 0; int AndroidNotificationId => 0;
        string TemplateId => ""; string TemplateName => "";
    }
    public interface IDisplayableNotification : INotification { void Display(); }
    public interface INotificationWillDisplayEvent { IDisplayableNotification Notification { get; } void PreventDefault(); }
    public interface INotificationReceivedEvent { IDisplayableNotification Notification { get; } void PreventDefault(); void PreventDefault(bool discard); }
    public interface INotificationServiceExtension { void OnNotificationReceived(INotificationReceivedEvent e); }
    public interface INotificationClickResult { string ActionId { get; } string Url { get; } } public interface INotificationClickEvent { INotification Notification { get; } INotificationClickResult Result { get; } }
    public interface IPermissionObserver { void OnNotificationPermissionChange(bool p); } public interface INotificationLifecycleListener { void OnWillDisplay(INotificationWillDisplayEvent e); } public interface INotificationClickListener { void OnClick(INotificationClickEvent e); }
    public interface INotificationsManager { bool Permission { get; } void AddPermissionObserver(IPermissionObserver o); void AddForegroundLifecycleListener(INotificationLifecycleListener l); void AddClickListener(INotificationClickListener l); void RequestPermission(bool f, Continue c); void ClearAllNotifications(); }
}
public class Push : Com.OneSignal.Android.Notifications.IDisplayableNotification, Com.OneSignal.Android.Notifications.INotificationWillDisplayEvent, Com.OneSignal.Android.Notifications.INotificationReceivedEvent, Com.OneSignal.Android.Notifications.INotificationClickEvent, Com.OneSignal.Android.Notifications.INotificationClickResult
{
    public string NotificationId { get; set; } = ""; public string Body { get; set; } = "New Message"; public Org.Json.JSONObject? AdditionalData { get; set; } public bool prevented, discarded;
    public Push(string id, string? fa) { NotificationId = id; AdditionalData = new(); if (fa != null) AdditionalData.d["fa"] = fa; }
    Com.OneSignal.Android.Notifications.IDisplayableNotification Com.OneSignal.Android.Notifications.INotificationWillDisplayEvent.Notification => this; Com.OneSignal.Android.Notifications.IDisplayableNotification Com.OneSignal.Android.Notifications.INotificationReceivedEvent.Notification => this;
    Com.OneSignal.Android.Notifications.INotification Com.OneSignal.Android.Notifications.INotificationClickEvent.Notification => this; public Com.OneSignal.Android.Notifications.INotificationClickResult Result => this; public string ActionId => ""; public string Url => "";
    public void PreventDefault() => prevented = true; public void PreventDefault(bool d) { prevented = true; discarded = d; } public void Display() { }
}
