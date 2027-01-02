// Stand-ins for the few types of Foundation and UserNotifications that Spixi-PushService/SpixiPushGate.cs names (tests: PushFixTests.cs). A dictionary holds what a push carries.
using System;
using System.Collections.Generic;
#nullable enable
#pragma warning disable CS8618
namespace Foundation
{
    public class NSObject { } public class NSString : NSObject { public string s; public NSString(string v) { s = v; } public override string ToString() => s; public override bool Equals(object? o) => o is NSString n && n.s == s; public override int GetHashCode() => s.GetHashCode(); }
    public class NSDictionary : NSObject { public Dictionary<NSString, NSObject> d = new(); public bool TryGetValue(NSString k, out NSObject? v) => d.TryGetValue(k, out v); public int Count => d.Count; public static NSDictionary FromObjectAndKey(NSObject o, NSObject k) { var r = new NSDictionary(); r.d[(NSString)k] = o; return r; } }
    public class NSUrl { public string? Path => null; } public class NSFileManager { public static NSFileManager DefaultManager = new(); public static string asked = ""; public NSUrl? GetContainerUrl(string g) { asked = g; return null; } }
    public class NSBundle { public static NSBundle MainBundle = new(); public Dictionary<string, NSObject> info = new(); public NSObject? ObjectForInfoDictionary(string key) => info.TryGetValue(key, out var v) ? v : null; }
}
namespace CoreFoundation { public enum OSLogLevel { Default } public class OSLog { public OSLog(string a, string b) { } public void Log(OSLogLevel l, string s) { } } }
namespace UserNotifications
{
    public enum UNNotificationInterruptionLevel { Active2, Passive2 } public class UNNotificationSound { } public class UNNotificationAttachment { }
    public class UNMutableNotificationContent
    {
        public string Title = "", Subtitle = "", Body = "", ThreadIdentifier = "", CategoryIdentifier = ""; public UNNotificationSound? Sound; public object? Badge; public UNNotificationInterruptionLevel InterruptionLevel; public double RelevanceScore = 1;
        public UNNotificationAttachment[] Attachments = Array.Empty<UNNotificationAttachment>(); public Foundation.NSDictionary UserInfo = new();
    }
}
