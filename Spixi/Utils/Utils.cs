using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.ApplicationModel;   // MainThread, and the Browser and Launcher of openExternal
using Spixi;
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;

namespace SPIXI
{
    public class Utils
    {
        /* The device's 12 / 24-hour setting for the pages: "h23", "h12", or "" when it is not known (a page then keeps the
         * default of its locale). HomePage registers the answer as the custom string `hourCycle`; the pages put it on
         * <html data-hour-cycle> and give it to Intl. An exception answers "". */
        public static string deviceHourCycle()
        {
            try
            {
#if ANDROID
                return Android.Text.Format.DateFormat.Is24HourFormat(Android.App.Application.Context) ? "h23" : "h12";
#elif IOS || MACCATALYST
                string fmt = Foundation.NSDateFormatter.GetDateFormatFromTemplate("j", (nuint)0, Foundation.NSLocale.CurrentLocale) ?? "";
                return fmt.Contains("a") ? "h12" : "h23";
#else
                string pattern = System.Globalization.CultureInfo.CurrentCulture.DateTimeFormat.ShortTimePattern ?? "";
                return pattern.Contains("h") ? "h12" : (pattern.Contains("H") ? "h23" : "");
#endif
            }
            catch (Exception)
            {
                return "";
            }
        }

        /// <summary>
        /// True when the participants of this chat must be shown masked. Only a GROUP can hide its participants: a bot
        /// room or a 1:1 chat never does, whatever the flag of its room info says. A group whose room info has not
        /// arrived yet counts as hidden (fail closed).
        /// Not for the money path: the tip refusal of SingleChatPage reads the raw flag on purpose.
        /// </summary>
        public static bool hidesParticipants(Friend? friend)
        {
            if (friend == null) { return false; }
            if (friend.type != FriendType.Group) { return false; }
            // fail CLOSED: a group whose room info has not arrived is treated as blind
            if (friend.metaData == null || friend.metaData.botInfo == null) { return true; }
            return friend.metaData.botInfo.hideParticipantAddresses;
        }

        public static DateTime unixTimeStampToDateTime(double unixTimeStamp)
        {
            // Unix timestamp is seconds past epoch
            DateTime dtDateTime = new(1970, 1, 1, 0, 0, 0, 0, DateTimeKind.Utc);
            dtDateTime = dtDateTime.AddSeconds(unixTimeStamp).ToLocalTime();
            return dtDateTime;
        }

        public static string unixTimeStampToString(double unixTimeStamp)
        {
            DateTime datetime = unixTimeStampToDateTime(unixTimeStamp);
            return datetime.ToString("MM/dd/yyyy HH:mm:ss");
        }

        public static string unixTimeStampToHumanFormatString(double unixTimeStamp)
        {
            DateTime datetime = unixTimeStampToDateTime(unixTimeStamp);
            return datetime.ToString("dd MMM, yyyy, h:mm tt");
        }

        public static string escapeHtmlParameter(string str)
        {
            return UiCommandText.escape(str);
        }

        public static string escapeHtmlParameter(byte[] str)
        {
            return Convert.ToBase64String(str);
        }

        private const int ImageUriCacheMax = 512, ImageUriCacheChars = 8 * 1024 * 1024;   // entries, and the characters of all (two bytes each): above one of them the oldest goes
        private static readonly ConcurrentDictionary<string, (DateTime mtime, long length, string uri, long at)> imageUriCache = new();

        /** Drops the cached avatar data URIs (the memory trim, and "forget" in Settings); imageToDataUri reads the file again. */
        internal static void dropImageUris() => imageUriCache.Clear();

        // A local avatar or app-icon FILE PATH becomes a data:image/…;base64 URI, so that the WebView of every platform
        // shows it (WKWebView does not load a file:// path from a folder other than the one of the html). What is not a
        // readable local file passes through unchanged: null or empty, an "img/…" marker, an http(s) URL, a missing path;
        // the pages show their own fallback for those. Cached by path and last write time.
        public static string imageToDataUri(string path)
        {
            if (string.IsNullOrEmpty(path)) return path;
            if (path.StartsWith("http", StringComparison.OrdinalIgnoreCase)) return path;   // remote URL — leave as-is
            // An "img/…" value is a marker: the page shows its own fallback picture for it. It must pass untouched and is
            // never read as a file.
            if (path.StartsWith("img/", StringComparison.OrdinalIgnoreCase)) return path;

            /* The avatar path of Ixian-Core can end in a cache-buster ("…_128.jpg?t=12"), which is not part of the file
             * name: it is cut for the read. Only the last "?t=" is cut, because a Windows long path ("\\?\C:\…") has a
             * '?' of its own. */
            string file = path;
            int q = file.LastIndexOf("?t=", StringComparison.Ordinal);
            if (q > 0)
            {
                file = file.Substring(0, q);
            }
            try
            {
                if (!File.Exists(file)) return path;                       // not a local file → shell degrades to gradient
                DateTime mtime = File.GetLastWriteTimeUtc(file);
                if (imageUriCache.TryGetValue(file, out var cached) && cached.mtime == mtime && cached.length == new FileInfo(file).Length)   // the length too: a file that was read while it was written can have the time of the whole one
                {
                    return cached.uri;
                }
                string mime = file.EndsWith(".jpg", StringComparison.OrdinalIgnoreCase) || file.EndsWith(".jpeg", StringComparison.OrdinalIgnoreCase) ? "image/jpeg"
                    : file.EndsWith(".gif", StringComparison.OrdinalIgnoreCase) ? "image/gif"
                    : "image/png";
                byte[] bytes = File.ReadAllBytes(file);
                string uri = "data:" + mime + ";base64," + Convert.ToBase64String(bytes);
                if (uri.Length > ImageUriCacheChars) return uri;   // it would push out all the others and then itself
                imageUriCache[file] = (mtime, bytes.Length, uri, System.Diagnostics.Stopwatch.GetTimestamp());
                // The flush of the lists walks all contacts in the same order: the limits stand above a long list, or no entry would live until its next use.
                while ((imageUriCache.Count > ImageUriCacheMax || imageUriCache.Values.Sum(e => (long)e.uri.Length) > ImageUriCacheChars)
                    && imageUriCache.OrderBy(e => e.Value.at).FirstOrDefault().Key is string oldest)
                {
                    imageUriCache.TryRemove(oldest, out _);
                }
                return uri;
            }
            catch
            {
                return path;   // IO/permission failure → fall back to the raw path (shell gradient-fallbacks)
            }
        }

        public static string amountToHumanFormatString(IxiNumber amount)
        {
            string amount_string = amount.ToString();
            if (amount > 1)
                return amount_string[..^6];
            return amount_string;
        }

        // An amount for a sentence that C# composes (an alert, a tip sheet): the integer part is grouped and the decimal
        // mark is chosen by the APP language, so that alerts agree with the pages. Full precision, trailing zeros cut:
        // these sentences show a shortfall, which is often the fee, and a cut to two decimals would hide it. Text only
        // (the amount never passes through a float), and for display only: the bridge keeps the canonical format.
        public static string amountToLocalizedDisplayString(IxiNumber amount)
        {
            string s = amount.ToString();
            bool neg = s.StartsWith("-");
            if (neg) s = s.Substring(1);
            string int_part = s;
            string frac_full = "";
            int dot = s.IndexOf('.');
            if (dot >= 0)
            {
                int_part = s.Substring(0, dot);
                frac_full = s.Substring(dot + 1);
            }
            string frac = frac_full.TrimEnd('0');
            string group_sep = ",", dec_sep = ".";
            // The culture is resolved only for the languages that the pages have a dictionary for (LOCALES in
            // scripts/build-strings-iife.mjs). For another language the pages group en-style, and the alerts must match.
            // A new dictionary: add the language here AND there. "cn-cn" is a file code, not a culture tag: it reads as zh-cn.
            string lang = SPIXI.Lang.SpixiLocalization.getCurrentLanguage();
            switch (lang)
            {
                case "de-de": case "es-co": case "fr-fr": case "pt-br":
                case "ru-ru": case "sl-si": case "sr-sp": case "en-us":
                case "it-it": case "id-id": case "lt-lt": case "cn-cn": case "ja-jp":
                case "sq-al":
                    try
                    {
                        var ci = System.Globalization.CultureInfo.GetCultureInfo(lang == "cn-cn" ? "zh-cn" : lang);
                        group_sep = ci.NumberFormat.NumberGroupSeparator;
                        dec_sep = ci.NumberFormat.NumberDecimalSeparator;
                    }
                    catch (Exception)
                    {
                        // unresolvable tag ("sr-sp" on some runtimes) → keep en defaults
                    }
                    break;
                default:
                    // no FE dictionary → the shell renders en — match it
                    break;
            }
            if (int_part.Length > 3)
            {
                var sb = new StringBuilder();
                int lead = int_part.Length % 3;
                if (lead > 0) sb.Append(int_part, 0, lead);
                for (int i = lead; i < int_part.Length; i += 3)
                {
                    if (sb.Length > 0) sb.Append(group_sep);
                    sb.Append(int_part, i, 3);
                }
                int_part = sb.ToString();
            }
            return (neg ? "-" : "") + int_part + (frac != "" ? dec_sep + frac : "");
        }

        public static string bytesToHumanFormatString(long bytes)
        {
            if (bytes < 1024)
                return $"{bytes} B";
            if (bytes < 1024 * 1024)
                return $"{(bytes / 1024.0):0.##} kB";
            return $"{(bytes / 1024.0 / 1024.0):0.##} MB";
        }

        // Every argument that is not null reaches the page base64-encoded: UiCommandText.build composes the one
        // executeUiCommand text (the off-thread push path uses the same composer). No value that C# did not encode
        // reaches the JS literal.
        public static void sendUiCommand(SpixiContentPage contentPage, string command, params string[] arguments)
        {
            try
            {
                contentPage.sendMessage(UiCommandText.build(command, arguments));
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in sendUiCommand " + e);
            }
        }

        /* MAUI's NavigationStack is a live UI-thread collection, and getChatPage / getChatPages run on network threads.
         * So the MAIN thread copies it (navigationStackSnapshot) and the other threads read the last copy. The copy is
         * made new at each main-thread read, at each push or pop of the root NavigationPage, and one time per UI tick;
         * a read from another thread also queues one refresh. */
        private static volatile Microsoft.Maui.Controls.Page[] navSnapshot = Array.Empty<Microsoft.Maui.Controls.Page>();
        private static int navRefreshQueued;   // 0/1 — one queued main-thread refresh at a time
        private static Microsoft.Maui.Controls.NavigationPage? navHooked;   // the root whose push/pop events refresh the copy

        /// <summary>The root NavigationStack as an array copy, safe from any thread. On the main thread it is
        /// fresh (and stored); elsewhere it is the last main-thread copy. Never throws; never null.</summary>
        public static Microsoft.Maui.Controls.Page[] navigationStackSnapshot()
        {
            if (MainThread.IsMainThread)
            {
                return refreshNavigationSnapshot();
            }
            if (System.Threading.Interlocked.Exchange(ref navRefreshQueued, 1) == 0)
            {
                try
                {
                    MainThread.BeginInvokeOnMainThread(() =>
                    {
                        System.Threading.Interlocked.Exchange(ref navRefreshQueued, 0);
                        refreshNavigationSnapshot();
                    });
                }
                catch (Exception)
                {
                    System.Threading.Interlocked.Exchange(ref navRefreshQueued, 0);
                }
            }
            return navSnapshot;
        }

        /// <summary>MAIN THREAD ONLY: copies the root NavigationStack into the snapshot and returns it.</summary>
        private static Microsoft.Maui.Controls.Page[] refreshNavigationSnapshot()
        {
            try
            {
                Microsoft.Maui.Controls.Page? root = Microsoft.Maui.Controls.Application.Current?.MainPage;
                if (root is Microsoft.Maui.Controls.NavigationPage np && !ReferenceEquals(np, navHooked))
                {
                    // a new root (App() sets MainPage per start) — refresh on its pushes and pops too
                    np.Pushed += (s, e) => refreshNavigationSnapshot();
                    np.Popped += (s, e) => refreshNavigationSnapshot();
                    np.PoppedToRoot += (s, e) => refreshNavigationSnapshot();
                    navHooked = np;
                }
                IReadOnlyList<Microsoft.Maui.Controls.Page>? stack = root?.Navigation?.NavigationStack;
                Microsoft.Maui.Controls.Page[] copy = new Microsoft.Maui.Controls.Page[stack?.Count ?? 0];
                for (int i = 0; i < copy.Length; i++)
                {
                    copy[i] = stack![i];
                }
                navSnapshot = copy;
                return copy;
            }
            catch (Exception e)
            {
                Logging.warn("navigation snapshot: the copy failed (" + e.GetType().Name + ")");
                return navSnapshot;
            }
        }

        public static SingleChatPage? getChatPage(Friend friend)
        {
            
            foreach (var item in navigationStackSnapshot())   // a main-thread copy, never the live stack
            {
                if (item is SingleChatPage)
                {
                    if (((SingleChatPage)item).friend == friend)
                    {
                        return (SingleChatPage)item;
                    }
                }
            }

            // An open conversation overlay is a live page outside the NavigationStack (on a phone too): message
            // routing must find it.
            foreach (var overlay in SpixiContentPage.getOverlayPages())
            {
                if (overlay is SingleChatPage overlayChat && overlayChat.friend == friend)
                {
                    return overlayChat;
                }
            }

            // A conversation that loads off-screen before it is shown is not in the NavigationStack yet, but its WebView
            // is live and takes UI pushes: a message that arrives in that window goes to it.
            if (SpixiContentPage.getStagingPage() is SingleChatPage stagingChat
                && stagingChat.friend == friend)
            {
                return stagingChat;
            }

            return null;
        }

        /* A SingleChatPage with no friend is the blank spare page that waits for the next chat. Every user of this list
         * reads `p.friend`, so the spare is left out here. */
        public static List<SingleChatPage> getChatPages()
        {
            List<SingleChatPage> chatPages = new();
            foreach (var item in navigationStackSnapshot())   // a main-thread copy, never the live stack
            {
                if (item is SingleChatPage stackChat && stackChat.friend != null)
                {
                    chatPages.Add(stackChat);
                }
            }
            foreach (var overlay in SpixiContentPage.getOverlayPages())   // the open conversation overlays (see getChatPage)
            {
                if (overlay is SingleChatPage overlayChat && overlayChat.friend != null && !chatPages.Contains(overlayChat))
                {
                    chatPages.Add(overlayChat);
                }
            }
            if (SpixiContentPage.getStagingPage() is SingleChatPage stagingChat
                && stagingChat.friend != null
                && !chatPages.Contains(stagingChat))
            {
                chatPages.Add(stagingChat);
            }
            return chatPages;
        }

        /* The one sanitiser for a value from the wire that goes into the log. Logging writes a message as it is, so a
         * value with a line break could write forged lines into ixian.log (a file that the user can share). logSafe makes
         * CR and LF a space, replaces each run of LOG_SAFE_TOKEN_MIN or more ASCII letters and digits with
         * "<redacted:n>" (an address is such a run; a type name, a GUID and a path have separators and stay), and cuts
         * the text to the clamp. Limits: U+2028 and U+2029 stay (the log writer does not break a line there), and a
         * short name is not redacted: this is not a privacy classifier. */
        private const int LOG_SAFE_MAX = 160;
        private const int LOG_SAFE_TOKEN_MIN = 26;

        public static string logSafe(string? value)
        {
            return logSafe(value, LOG_SAFE_MAX);
        }

        /// <summary>The same rule with a caller-chosen clamp. `max` of 0 or less means no
        /// clamp; the flattening and the redaction always run.</summary>
        public static string logSafe(string? value, int max)
        {
            string safe = (value ?? string.Empty).Replace('\r', ' ').Replace('\n', ' ');
            safe = redactLongTokens(safe);
            if (max > 0 && safe.Length > max)
            {
                safe = safe.Substring(0, max);
            }
            return safe;
        }

        // The redaction itself. Hand-written rather than a Regex, because this runs on a log
        // path that a hostile push can drive: a linear scan cannot backtrack.
        private static string redactLongTokens(string value)
        {
            StringBuilder sb = new StringBuilder(value.Length);
            int start = 0;                       // where the current letters-and-digits run began
            for (int i = 0; i <= value.Length; i++)
            {
                if (i < value.Length && isLogTokenChar(value[i]))
                {
                    continue;                    // still inside the run
                }
                int run = i - start;
                if (run >= LOG_SAFE_TOKEN_MIN)
                {
                    sb.Append("<redacted:").Append(run).Append('>');
                }
                else if (run > 0)
                {
                    sb.Append(value, start, run);
                }
                if (i < value.Length)
                {
                    sb.Append(value[i]);
                }
                start = i + 1;
            }
            return sb.ToString();
        }

        // ASCII only, on purpose: base58, base64 and hex are ASCII, and a non-ASCII word is
        // not address-shaped.
        private static bool isLogTokenChar(char c)
        {
            return (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9');
        }

        // the longest amount text that safeScanPayload forwards
        private const int SCAN_AMOUNT_MAX = 32;

        /* The address part of a scanned text: all before the FIRST colon, whatever the tail says (the grammar is
         * addr · addr:ixi · addr:send:<amount>). A text with no colon, or one that starts with it, comes back whole.
         * NOT for app links: a mini-app URL has "://", and this rule would cut it to "https". The two add-app scan
         * branches (AppNewPage.processQRResult, the app branch of HomePage.processQRResult) cut at ":ixi" for that
         * reason, and must stay so. */
        public static string scanAddressOf(string payload)
        {
            if (string.IsNullOrEmpty(payload))
            {
                return "";
            }
            int sep = payload.IndexOf(':');
            return sep > 0 ? payload.Substring(0, sep) : payload;
        }

        /* Bounds what a scanned QR text forwards to the wallet page as `quickScanResult`. The page reads a small closed
         * grammar: addr · addr:ixi · addr:send:<amount>. A tail outside it is DROPPED and the address alone goes on
         * (fail closed); an amount passes only as digits with at most one decimal point, and as written.
         * The address is NOT validated here: the caller does that (ExtendedAddress.Validate) on the same leading part.
         * This is no payment check: the native confirm reads recipient, amount and fee again, and only it signs.
         * Callers: the two quickScanResult pushes of HomePage; a test refuses such a push that has no call of this. */
        public static string safeScanPayload(string payload)
        {
            if (string.IsNullOrEmpty(payload))
            {
                return "";
            }
            /* Self-contained on purpose: a test cuts this method and isPlainAmount out of the file and runs them alone.
             * A call of another helper (scanAddressOf too) is out of reach there, so the first-colon rule stands here
             * a second time. */
            int sep = payload.IndexOf(':');
            if (sep < 0)
            {
                return payload;                                  // a bare address: no tail to bound
            }
            string addr = payload.Substring(0, sep);
            string tail = payload.Substring(sep + 1);
            if (tail.Equals("ixi", StringComparison.Ordinal))
            {
                return addr + ":ixi";
            }
            if (tail.StartsWith("send:", StringComparison.Ordinal))
            {
                string amount = tail.Substring("send:".Length);
                if (isPlainAmount(amount))
                {
                    return addr + ":send:" + amount;
                }
            }
            return addr;                                         // unrecognised tail: dropped
        }

        // An amount is a number. Digits, at most one decimal point, at least one digit, and
        // short. Everything else — a sign, an exponent, a separator, a second colon, an empty
        // string — is refused, so the refusal is the default branch.
        private static bool isPlainAmount(string amount)
        {
            if (string.IsNullOrEmpty(amount) || amount.Length > SCAN_AMOUNT_MAX)
            {
                return false;
            }
            bool digit = false;
            bool point = false;
            foreach (char c in amount)
            {
                if (c >= '0' && c <= '9')
                {
                    digit = true;
                    continue;
                }
                if (c == '.' && !point)
                {
                    point = true;
                    continue;
                }
                return false;
            }
            return digit;
        }

        /* The kinds of link that openExternal gives to the system. openExternal is the one place of the app that opens
         * a link outside it: a page or a handler calls it and never a platform "open" API of its own. A test walks the
         * C# tree for that by method name; it cannot see reflection or code of another assembly. */
        public enum ExternalTarget
        {
            Web,           // http and https, and the host must be the host the user read
            MailCompose    // mailto only
        }

        /// <summary>Opens a web link with the STRICT kind. Returns false for every refusal.
        /// Read the two-argument overload for what a true return does and does not mean.</summary>
        public static bool openExternal(string? url)
        {
            return openExternal(url, ExternalTarget.Web);
        }

        /// <summary>Opens an external link of the named kind. Returns false for every refusal
        /// and for a synchronous failure. A TRUE return means the link passed the gate and the
        /// hand-off was ACCEPTED. It does NOT mean a browser opened. Browser.OpenAsync completes
        /// asynchronously and this method is synchronous, so a failure raised inside that Task
        /// is LOGGED by the continuation below. It cannot be returned.</summary>
        public static bool openExternal(string? url, ExternalTarget kind)
        {
            Uri? target = null;
            if (string.IsNullOrEmpty(url) || !Uri.TryCreate(url, UriKind.Absolute, out target) || target == null)
            {
                Logging.warn("openExternal refused a link: unparsable, kind=" + kind);
                return false;
            }

            // The text is parsed ONE time: the Uri that passes this test is the object that is handed off.
            // Web: http or https, and no userinfo. With userinfo the real host stands behind text that reads as the host
            // ("https://shop.example@other.example/"); the rule is that the host that opens is the host that the user read.
            // MailCompose: mailto only, with no userinfo test (.NET reads the name of "mailto:name@host" as userinfo).
            // Fail closed: an unknown kind or scheme is refused. Do NOT use IsAllowedURL here: it is a gate for
            // subresources and answers true for every scheme that is not http.
            bool admit = kind == ExternalTarget.Web
                ? (target.Scheme.Equals(Uri.UriSchemeHttp, StringComparison.Ordinal)
                    || target.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.Ordinal))
                  && target.UserInfo.Length == 0
                : kind == ExternalTarget.MailCompose
                  && target.Scheme.Equals(Uri.UriSchemeMailto, StringComparison.Ordinal);

            // Limit: only the parsed Uri is tested. That the text is the one that the user saw is the duty of the
            // caller (no decode of a link between the confirm and this call).
            // The log lines here have the kind, the scheme and the exception type only: never the link, never ex.Message.
            if (!admit)
            {
                Logging.warn("openExternal refused a link: kind=" + kind + " scheme=" + target.Scheme);
                return false;
            }

            try
            {
                /* Not awaited: most callers are synchronous event handlers. So the catch below sees only a synchronous throw;
                 * the usual failure (no browser, nothing takes the intent) comes inside the Task, and the continuation logs it.
                 * A mail link goes to the Launcher: Browser.OpenAsync is an in-app browser on iOS and Mac (http and https only). */
                (kind == ExternalTarget.MailCompose ? Launcher.Default.OpenAsync(target) : Browser.Default.OpenAsync(target)).ContinueWith(t =>
                {
                    if (t.IsFaulted || t.IsCanceled || !t.Result)
                    {
                        Logging.error("openExternal handoff failed: kind=" + kind + " scheme=" + target.Scheme + " " + (t.Exception?.GetBaseException().GetType().Name ?? (t.IsCanceled ? "canceled" : "refused")));
                    }
                });
                return true;
            }
            catch (Exception ex)
            {
                Logging.error("openExternal handoff failed: kind=" + kind + " scheme=" + target.Scheme + " " + ex.GetType().Name);
                return false;
            }
        }

        /* The "Report a translation problem" link (ixian:reportTranslation:<langCode>, Settings and Launch). The page
         * sends a language code only. C# tests it against the app's own language list and builds the one mailto link
         * itself (S9FixRules.translationReportMailto): no address, subject or body comes from the page, and an unknown
         * code opens nothing. The log line has fixed words only. */
        public static bool openTranslationReport(string? langCode)
        {
            string? url = S9FixRules.translationReportMailto(langCode, SPIXI.Lang.SpixiLocalization.getLanguageCodes());
            if (url == null)
            {
                Logging.warn("reportTranslation: the language code was refused");
                return false;
            }
            return openExternal(url, ExternalTarget.MailCompose);
        }

        public static bool IsAllowedURL(string url)
        {
            if (url.StartsWith("http", StringComparison.OrdinalIgnoreCase)
                || url.StartsWith("https", StringComparison.OrdinalIgnoreCase))
            {
                string rx_pattern = @"^https://[A-Za-z0-9]+\.(tenor|giphy)\.com/[A-Za-z0-9_/=%\?\-\.\&]+$";

                if (Regex.IsMatch(url, rx_pattern)
                    || url.StartsWith("https://apps.spixi.io/", StringComparison.OrdinalIgnoreCase))
                {
                    // Allow tenor and giphy URLs
                    return true;
                }

                return false;
            }

            return true;
        }
    }
}
