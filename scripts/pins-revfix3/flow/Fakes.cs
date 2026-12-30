// revfix3 flow run: stand-ins for MAUI and for the app's platform glue. The pages, the rules, the wallet, the account storage and the contact list are the real code.
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Security.Cryptography;
using System.Threading;
using System.Threading.Tasks;

namespace Mono.Nat { public enum Protocol { Tcp, Udp } }
namespace IXICore.Network { public class UPnP { public Task<System.Net.IPAddress> GetExternalIPAddress() => null; public bool MapPublicPort(Mono.Nat.Protocol p, int a, System.Net.IPAddress i) => false; } }

namespace IXICore
{
    // Core's own formats with the .NET primitives: PBKDF2-SHA1 with 10,000 rounds and AES-GCM, as BouncyCastle.cs does
    public class BouncyCastle : ICryptoLib
    {
        public static bool keysFail;
        public IxianKeyPair generateKeys(int keySize, int version)
        {
            if (keysFail) return null;
            byte[] pub = getSecureRandomBytes(550); pub[0] = 1;
            return new IxianKeyPair { privateKeyBytes = getSecureRandomBytes(2300), publicKeyBytes = pub };
        }
        static byte[] key(string p, byte[] salt) => Rfc2898DeriveBytes.Pbkdf2(p, salt, 10000, HashAlgorithmName.SHA1, 16);
        public byte[] encryptWithPassword(byte[] data, string password, bool g)
        {
            byte[] salt = getSecureRandomBytes(16), iv = getSecureRandomBytes(12), c = new byte[data.Length], tag = new byte[16];
            using var a = new AesGcm(key(password, salt), 16); a.Encrypt(iv, data, c, tag);
            return salt.Concat(iv).Concat(c).Concat(tag).ToArray();
        }
        public byte[] decryptWithPassword(byte[] d, string password, bool g)
        {
            byte[] salt = new byte[16]; for (int i = 0; i < 16; i++) salt[i] = d[i];
            try
            {
                byte[] iv = d[16..28], tag = d[^16..], c = d[28..^16], r = new byte[c.Length];
                using var a = new AesGcm(key(password, salt), 16); a.Decrypt(iv, c, tag, r); return r;
            }
            catch (Exception) { return null; }
        }
        public byte[] getSecureRandomBytes(int n) => RandomNumberGenerator.GetBytes(n);
        static byte[] h(byte[] i, int o, int n) => SHA512.HashData(n == 0 ? i.AsSpan(o) : i.AsSpan(o, n));
        public byte[] sha3_256(byte[] i, int o = 0, int n = 0) => h(i, o, n)[..32];
        public byte[] sha3_512(byte[] i, int o = 0, int n = 0) => h(i, o, n);
        public byte[] sha3_512Trunc(byte[] i, int o = 0, int n = 0, int l = 44) => h(i, o, n)[..l];
        public byte[] sha3_512sq(byte[] i, int o = 0, int n = 0) => h(h(i, o, n), 0, 0);
        public byte[] sha3_512sqTrunc(byte[] i, int o = 0, int n = 0, int l = 44) => h(h(i, o, n), 0, 0)[..l];
        static Exception no() => new NotSupportedException();
        public byte[] getSignature(byte[] a, byte[] b) => throw no(); public bool verifySignature(byte[] a, byte[] b, byte[] c) => throw no();
        public byte[] encryptWithRSA(byte[] a, byte[] b) => throw no(); public byte[] decryptWithRSA(byte[] a, byte[] b) => throw no();
        public byte[] encryptWithAES(byte[] a, byte[] b, bool c) => throw no(); public byte[] encryptWithAES(byte[] a, byte[] b, byte[] c, bool d) => throw no();
        public byte[] decryptWithAES(byte[] a, byte[] b, bool c, int d = 0) => throw no(); public byte[] decryptWithAES(byte[] a, byte[] b, byte[] c, bool d, int e = 0) => throw no();
        public byte[] encryptWithChacha(byte[] a, byte[] b) => throw no(); public byte[] encryptWithChacha(byte[] a, byte[] b, byte[] c) => throw no(); public byte[] encryptWithChachaPoly1305(byte[] a, byte[] b, byte[] c, byte[] d) => throw no();
        public byte[] decryptWithChacha(byte[] a, byte[] b) => throw no(); public byte[] decryptWithChacha(byte[] a, byte[] b, byte[] c, int d) => throw no(); public byte[] decryptWithChachaPoly1305(byte[] a, byte[] b, byte[] c, byte[] d, int e) => throw no();
        public bool testKeys(byte[] a, IxianKeyPair k) => true;
        public byte[] deriveSymmetricKey(byte[] a, int b, byte[] c = null, byte[] d = null) => throw no();
        public (byte[] publicKey, byte[] privateKey) generateECDHKeyPair() => throw no(); public byte[] deriveECDHSharedKey(byte[] a, byte[] b) => throw no();
        public (byte[] publicKey, byte[] privateKey) generateMLKemKeyPair() => throw no(); public (byte[] ciphertext, byte[] sharedSecret) encapsulateMLKem(byte[] a) => throw no(); public byte[] decapsulateMLKem(byte[] a, byte[] b) => throw no();
    }
}

namespace Microsoft.Maui.ApplicationModel
{
    public static class MainThread
    {
        public static bool IsMainThread => true;
        public static void BeginInvokeOnMainThread(Action a) => a();
        public static Task<T> InvokeOnMainThreadAsync<T>(Func<Task<T>> f) => f();
        public static Task<T> InvokeOnMainThreadAsync<T>(Func<T> f) => Task.FromResult(f());
    }
}
namespace Microsoft.Maui.Storage
{
    public class Prefs
    {
        public readonly Dictionary<string, object> d = new();
        public string file;   // the texts live on the disk, as on a device: a killed process keeps them (revfix10)
        public void open(string f) { file = f; if (File.Exists(f)) foreach (string l in File.ReadAllLines(f)) d[l.Split('=')[0]] = l.Substring(l.IndexOf('=') + 1); }
        void save() { if (file != null) File.WriteAllLines(file, d.Where(x => x.Value is string).Select(x => x.Key + "=" + x.Value)); }
        public void Set<T>(string k, T v) { d[k] = v; save(); }
        public T Get<T>(string k, T dflt) => d.TryGetValue(k, out var v) ? (T)v : dflt;
        public void Remove(string k) { d.Remove(k); save(); }
        public bool ContainsKey(string k) => d.ContainsKey(k);
    }
    public static class Preferences { public static Prefs Default = new(); }
}
namespace Microsoft.Maui.Devices
{
    public struct DevicePlatform { public string n; public static DevicePlatform WinUI = new() { n = "w" }, MacCatalyst = new() { n = "m" }; public static bool operator ==(DevicePlatform a, DevicePlatform b) => a.n == b.n; public static bool operator !=(DevicePlatform a, DevicePlatform b) => a.n != b.n; public override bool Equals(object o) => false; public override int GetHashCode() => 0; }
    public static class DeviceInfo { public static DevicePlatform Platform = DevicePlatform.WinUI; }
}
namespace Microsoft.Maui.Controls.Xaml { public enum XamlCompilationOptions { Compile } public class XamlCompilationAttribute : Attribute { public XamlCompilationAttribute(XamlCompilationOptions o) { } } }
namespace Microsoft.Maui.Controls
{
    public class WebNavigatedEventArgs : EventArgs { }
    public class WebNavigatingEventArgs : EventArgs { public string Url; public bool Cancel; }
    public class WebView { }
    public class Nav { public List<Page> NavigationStack = new(); public Task PushAsync(Page p, bool a) { SPIXI.UI.log.Add("home"); return Task.CompletedTask; } }
    public class Page
    {
        public Nav Navigation = new();
        public Task DisplayAlert(string t, string m, string c) { SPIXI.UI.alerts.Add(t + " | " + m); return Task.CompletedTask; }
        public Task<bool> DisplayAlert(string t, string m, string ok, string c) { SPIXI.UI.alerts.Add(t + " | " + m + " | " + ok + " | " + c); return Task.FromResult(SPIXI.UI.answer()); }
        protected virtual bool OnBackButtonPressed() => false;
        protected virtual void OnDisappearing() { }
    }
    public class NavigationPage : Page { public static void SetHasNavigationBar(object o, bool b) { } }
    public class Application { public static Application Current = new(); public Page MainPage = new(); }
}
namespace Spixi
{
    public class App : Microsoft.Maui.Controls.Application { public bool isAppLockActive; }
    public static class SPowerManager { public static bool AquireLock(string s) => true; public static bool ReleaseLock(string s) => true; }
    public static class SFilePicker
    {
        public static byte[] next;
        static SPIXI.Interfaces.SpixiImageData give() => next == null ? null : new SPIXI.Interfaces.SpixiImageData { name = "picked", stream = new MemoryStream(next) };
        public static Task<SPIXI.Interfaces.SpixiImageData> PickImageAsync() => Task.FromResult(give());
        public static Task<SPIXI.Interfaces.SpixiImageData> PickFileAsync() => Task.FromResult(give());
        public static byte[] ResizeImage(byte[] b, int w, int h, int q) => b;
    }
    public static class SFileOperations
    {
        public static bool throws; public static byte[] shared;
        public static Task<bool> share(string p, string t) { if (throws) throw new IOException("no share"); shared = File.ReadAllBytes(p); return Task.FromResult(true); }
        public static string answer = "unknown"; public static Action shown;   // revfix10: the word of the platform, and what happens while its sheet is open
        public static Task<string> shareBackup(string p, string t) { share(p, t); shown?.Invoke(); return Task.FromResult(answer); }
    }
}
namespace SPIXI.Interfaces { public class SpixiImageData { public string name; public Stream stream; } }
namespace SPIXI.Lang
{
    public static class SpixiLocalization { static readonly Dictionary<string, string> en = File.ReadAllLines(Environment.GetEnvironmentVariable("FLOW_LANG")).Where(l => l.Contains(" = ")).ToDictionary(l => l.Split(" = ")[0], l => l.Substring(l.IndexOf(" = ") + 3));
        public static string _SL(string k) => en.TryGetValue(k, out var v) ? v : null; public static void addCustomString(string a, string b) { } public static bool loadLanguage(string l) => true; }
}
namespace SPIXI.Meta { public static class SNotificationPrefs { public static bool accountDeleted; } }   // LaunchPage.OldAccount and Node take the mark of Delete account away
namespace SPIXI.Meta
{
    public static class Config
    {
        public static string walletFile = "wallet.ixi", spixiUserFolder = "", version = "t";
        public static int encryptionRetryPasswordAttempts = 3; public static long backupReminder = 1; public static bool defaultXamarinAnimations = false;
    }
}
namespace SPIXI
{
    public static class UI
    {
        public static List<string> log = new(), alerts = new();
        public static Func<bool> answer = () => true;
        public static void clear() { lock (log) { log.Clear(); alerts.Clear(); } }
    }
    public class SpixiContentPage : Microsoft.Maui.Controls.Page
    {
        protected Microsoft.Maui.Controls.WebView webView = new();
        protected void InitializeComponent() { }
        protected void loadPage(Microsoft.Maui.Controls.WebView w, string f) { }
        protected bool onNavigatingGlobal(string u) => false;
        protected void popPageAsync() { }
        protected void removePage(object p) { }
        public Task<bool> displaySpixiAlert(string t, string m, string ok, string c, bool n = false) { UI.alerts.Add("ASK " + t + " | " + m + " | " + ok + " | " + c); return Task.FromResult(UI.answer()); }
        public Task displaySpixiAlert(string t, string m, string c) { UI.alerts.Add(t + " | " + m); return Task.CompletedTask; }
    }
    public class HomePage : SpixiContentPage { public static HomePage Instance(bool f) => new(); }
    public static class Utils
    {
        public static void sendUiCommand(SpixiContentPage p, string c, params string[] a) { lock (UI.log) UI.log.Add(c); }
        public static void openTranslationReport(string s) { }
        public static string imageToDataUri(string p) => p;
    }
    public static class SConfirm { public static bool isOpen; }
    public static class ChatMediaStore { public static void wipe() { } }
    public static class SAvatarHeal { public static void restored() { } public static void clear() { } }   // the marks for the pictures after a restore (scripts/pins-avatarheal/run.mjs)
    public static class SAutoDownload { public static bool loadPictures; public static string setting; }
    public static class S11ChatRules { public const string AutoOff = "off"; }
    public static class SPayments { public const string PAYMENT_AUTH_PREF = "paymentauth"; public static bool paymentAuthSupported() => false; }
    public static class SpixiFlags { public static bool S20G = true, DefaultAppLockOn = false, DefaultPayConfirmOn = false, DefaultMediaTapToLoad = false, DefaultListCompact = false; }
    public static class WalletPassStore { public static string stored; public static bool write(string p) { stored = p; return true; } public static string read() => stored; }
}
