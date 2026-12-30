using IXICore.Meta;
using IXICore.Utils;
using SPIXI.Interfaces;
using System;
using System.Collections.Generic;
using System.IO;
using Spixi;

namespace SPIXI.Lang
{
    public static class SpixiLocalization
    {
        private static List<string> languages = new List<string> {
            "cn-cn",
            "en-us",
            "es-co",
            "de-de",
            "id-id",
            "fr-fr",
            "it-it",
            "ja-jp",
            "lt-lt",
            "pt-br",
            "ru-ru",
            "sl-si",
            "sq-al",
            "sr-sp"
        };

        /** The language codes of the app, read-only. Utils.openTranslationReport accepts only a code of this list from a page, before it makes the
         * address of the mail. */
        public static IReadOnlyList<string> getLanguageCodes()
        {
            return languages.AsReadOnly();
        }

        private static bool loaded = false;
        private static string language = "en-us";
        private static Dictionary<string, string> localizedStrings = new Dictionary<string, string>();
        /* The version of the dictionary. Each change of what `*SL{}` gives (a language was loaded, a custom string was set) counts it up.
         * generatePage keeps its finished documents by (file, version): with no change a page is not translated again, and a change makes every kept
         * document old at once. It is about KEPT documents only. A page that is open keeps the values that its document was made with; it hears of a
         * change by a push of its own (theme, developer mode, insets).
         * Pages are made on several threads: so Interlocked for the count and Volatile for the read. A plain `++` can lose one of two changes, and
         * the pages would then use old documents until the app ends. */
        private static int dictionaryVersion = 0;
        public static int getDictionaryVersion() { return System.Threading.Volatile.Read(ref dictionaryVersion); }
        /* AndroidInsetTop is here with "0", and MainActivity writes the real value on Android. Every page has this key in its head, and a key that is
         * not known is an error in the log at each load. On iOS, Mac and Windows "0" is right: the pages read env(safe-area-inset-top) there. */
        private static Dictionary<string, string> customStrings = new Dictionary<string, string>()
        {
            { "AndroidInsetTop", "0" },
            // The same for the bottom: "0" on iOS, Mac and Windows, where `--safe-bottom` reads env(safe-area-inset-bottom).
            { "AndroidInsetBottom", "0" },
            // The same for the sides: a display cutout or the bar with three buttons, in landscape. Android writes them.
            { "AndroidInsetLeft", "0" },
            { "AndroidInsetRight", "0" },
            // The platform, fixed at compile time. The pages put it into `data-platform` and use it ONLY for the customs of a platform (a rail or a
            // tab bar in landscape), never for what a device CAN do: that is tested.
            { "SpixiPlatform", PLATFORM_NAME },
            // `data-p1` for the pages: "1" writes the [P1] timing lines, in developer builds only. Temporary: it goes with the [P1] lines.
            { "SpixiP1", P1_FLAG }
        };
#if SPIXI_DEV_COEXIST
        private const string P1_FLAG = "1";
#else
        private const string P1_FLAG = "0";
#endif
#if ANDROID
        private const string PLATFORM_NAME = "android";
#elif IOS
        private const string PLATFORM_NAME = "ios";
#elif MACCATALYST
        private const string PLATFORM_NAME = "maccatalyst";
#elif WINDOWS
        private const string PLATFORM_NAME = "windows";
#else
        private const string PLATFORM_NAME = "";
#endif

        public static bool loadLanguage(string lang)
        {
            loaded = false;

            // The code of the FILE that was loaded, not the one that was asked for: "it-ch" gets the file it-it. getCurrentLanguage() gives this one,
            // because the number format in Utils and the language list of the settings know only the codes of the files.
            string resolved_lang = lang;
            Stream? file_stream = null;
            try
            {
                string lang_file_path = "";
                if (languages.Contains(lang))
                {
                    lang_file_path = Path.Combine("lang", lang + ".txt");
                }
                else
                {
                    string lang_part = lang.Substring(0, lang.IndexOf('-'));
                    string found_lang_part = languages.Find(x => x.StartsWith(lang_part))!;
                    if (found_lang_part != null)
                    {
                        lang_file_path = Path.Combine("lang", found_lang_part + ".txt");
                        resolved_lang = found_lang_part;
                    }
                }
                if(lang_file_path != "")
                {
                    file_stream = SPlatformUtils.getAsset(lang_file_path);
                }
            }
            catch(Exception)
            {
                file_stream = null;
            }
            if (file_stream == null)
            {
                Logging.error("Unknown language " + lang);
                return false;
            }

            Dictionary<string, string> localized_strings = new();

            StreamReader sr = new(file_stream);
            string last_key = "";

            bool success = true;

            // A bad file must never fail SILENTLY and must never throw out of here: a WebView event calls this. Each failure names the file and the
            // line in the log.
            int line_number = 0;
            try
            {
                while (!sr.EndOfStream)
                {
                    line_number++;
                    string line = sr.ReadLine()!.Trim();
                    if (line == "" || line.StartsWith(";"))
                    {
                        continue;
                    }

                    int sep_index = line.IndexOf("=");
                    if (sep_index == -1)
                    {
                        Logging.error("Language file " + lang + " error on line " + line_number + ": missing '=' separator");
                        success = false;
                        break;
                    }

                    last_key = line.Substring(0, sep_index).Trim();
                    string value = line.Substring(sep_index + 1).Trim();
                    if (last_key == "")
                    {
                        Logging.error("Language file " + lang + " error on line " + line_number + ": empty key");
                        success = false;
                        break;
                    }
                    localized_strings.Add(last_key, value);
                }
            }
            catch (Exception ex)
            {
                Logging.error("Language file " + lang + " failed to parse on line " + line_number + " (key '" + last_key + "'): " + ex.Message);
                success = false;
            }
            finally
            {
                // In a finally: the streams are closed also when the log line above throws.
                try { sr.Close(); sr.Dispose(); } catch (Exception) { }
                try { file_stream.Close(); file_stream.Dispose(); } catch (Exception) { }
            }

            foreach (var customString in customStrings)
            {
                localized_strings.AddOrReplace(customString.Key, customString.Value);
            }

            if (!success)
            {
                Logging.error("Language " + lang + " was NOT loaded; the previous language stays active.");
                return false;
            }

            loaded = true;
            localizedStrings = localized_strings;
            language = resolved_lang;
            System.Threading.Interlocked.Increment(ref dictionaryVersion);   // every kept document is old now

            return true;
        }

        public static void addCustomString(string key, string value)
        {
            /* A value that has NOT changed must not count up the version: the insets listener of Android calls this for all four sides at each move
             * of the keyboard, and every kept document would be made again, on the UI thread. */
            if (customStrings.TryGetValue(key, out string? existing) && existing == value
                && localizedStrings.TryGetValue(key, out string? live) && live == value)   // both dictionaries have it already
            {
                return;
            }
            customStrings.AddOrReplace(key, value);
            localizedStrings.AddOrReplace(key, value);
            System.Threading.Interlocked.Increment(ref dictionaryVersion);   // a value in the documents changed: see getDictionaryVersion
        }

        public static string getLocalizedString(string key)
        {
            if(!loaded)
            {
                loadLanguage(language);
            }
            if(localizedStrings.ContainsKey(key))
            {
                return localizedStrings[key];
            }
            return null;
        }

        public static string _SL(string key)
        {
            return getLocalizedString(key);
        }

        public static string getCurrentLanguage()
        {
            return language;
        }

        /* Writes the translated document of a page. true = a WHOLE document is on the disk: only after the writer has flushed and closed. false = the
         * source is missing, or the copy failed.
         * ⚠ The caller must use this answer and not File.Exists: the target can be there from an earlier version of the app, because its folder lives
         * longer than an update, and an old document looks quite normal. generatePage counts a document as new only at true.
         * It does not throw: the constructor of a page calls it on the UI thread. */
        public static bool localizeHtml(string html_file_path, string localized_file_path)
        {
            if(!File.Exists(html_file_path))
            {
                Logging.error("HTML File doesn't exist: " + html_file_path);
                return false;
            }
            /* `?`: both are null after a good close, and the finally below reads that. */
            StreamReader? sr = null;
            StreamWriter? sw = null;
            /* Has THIS CALL emptied the target? Only then the catch may delete it. */
            bool truncatedTarget = false;
            try
            {
                sr = File.OpenText(html_file_path);
                sw = File.CreateText(localized_file_path);
                truncatedTarget = true;   // CreateText returned: the target is now this call's, and empty

                while (!sr.EndOfStream)
                {
                    string line = sr.ReadLine().Trim();
                    if(line == "")
                    {
                        continue;
                    }
                    while (line.Contains("*SL{"))
                    {
                        string key = line.Substring(line.IndexOf("*SL{") + 4);
                        key = key.Substring(0, key.IndexOf("}"));
                        string value = _SL(key);
                        if (value == null)
                        {
                            Logging.error("Unknown localization key; " + key);
                            value = "";
                        }
                        line = line.Replace("*SL{" + key + "}", value);
                    }
                    sw.WriteLine(line);
                }

                sr.Close();
                sr.Dispose();
                sr = null;

                sw.Flush();
                sw.Close();
                sw.Dispose();
                sw = null;

                return true;   // ⚠ the ONLY true: the writer has flushed and closed
            }
            catch (Exception ex)
            {
                Logging.error("localizeHtml failed writing " + Path.GetFileName(localized_file_path) + ": " + ex.GetType().Name);
                /* DELETE the half document, BUT ONLY WHEN THIS CALL HAS EMPTIED THE TARGET. generatePage can fall back to a document of an earlier
                 * version, and on the disk a half one looks the same: half a page would be shown.
                 * ⚠ The test is `truncatedTarget`, NOT `File.Exists`. When the SOURCE cannot be opened (another program holds it), the target was not
                 * touched and is a whole document of before: it must stay. File.CreateText either returns with an empty target or throws without
                 * touching it, so the flag stands right behind it. */
                try
                {
                    if (sw != null) { try { sw.Close(); sw.Dispose(); } catch (Exception) { } sw = null; }
                    if (truncatedTarget && File.Exists(localized_file_path)) { File.Delete(localized_file_path); }
                }
                catch (Exception delEx)
                {
                    Logging.error("localizeHtml could not remove the partial file " + Path.GetFileName(localized_file_path) + ": " + delEx.GetType().Name);
                }
                return false;
            }
            finally
            {
                // The success path nulled both out already; this closes whatever a throw left open.
                try { sr?.Close(); sr?.Dispose(); } catch (Exception) { }
                try { sw?.Close(); sw?.Dispose(); } catch (Exception) { }
            }
        }

        public static string localizeHtml(Stream stream)
        {
            StreamReader sr = new StreamReader(stream);
            /* A StringBuilder: the documents are more than a megabyte, and `lines += line` copies all of it again at each line. On Android each page
             * comes this way, on the UI thread. */
            var lines = new System.Text.StringBuilder(
                stream.CanSeek ? (int)Math.Min(stream.Length + (stream.Length / 4), int.MaxValue / 2) : 1 << 21);
            while (!sr.EndOfStream)
            {
                string line = sr.ReadLine().Trim();
                if (line == "")
                {
                    continue;
                }
                while (line.Contains("*SL{"))
                {
                    string key = line.Substring(line.IndexOf("*SL{") + 4);
                    key = key.Substring(0, key.IndexOf("}"));
                    string value = _SL(key);
                    if (value == null)
                    {
                        Logging.error("Unknown localization key; " + key);
                        value = "";
                    }
                    line = line.Replace("*SL{" + key + "}", value);
                }
                lines.Append(line);
                lines.Append('\n');
            }

            sr.Close();
            sr.Dispose();

            return lines.ToString();
        }

        private static Dictionary<string, (int argCount, string localizedString)>? testFile(string path)
        {
            Dictionary<string, (int, string)>? keys = new Dictionary<string, (int, string)>();

            Stream file_stream = SPlatformUtils.getAsset(path);

            StreamReader sr = new StreamReader(file_stream);

            int line_count = 0;

            string last_key;

            while (!sr.EndOfStream)
            {
                line_count++;
                string? line = sr.ReadLine()?.Trim();
                if (line == null
                    || line == ""
                    || line.StartsWith(";"))
                {
                    continue;
                }

                int sep_index = line.IndexOf("=");
                if (sep_index == -1)
                {
                    Logging.error("Language file " + path + " error on line: " + line_count + ", missing '=' separator");
                    keys = null;
                    break;
                }

                last_key = line.Substring(0, sep_index).Trim();
                string value = line.Substring(sep_index + 1).Trim();
                if (last_key == "")
                {
                    Logging.error("Language file " + path + " error on line: " + line_count + ", key is empty/null");
                    keys = null;
                    break;
                }

                if(last_key.Contains("\"") || value.Contains("\""))
                {
                    Logging.error("Language file " + path + " error on line: " + line_count + ", '\"' character was used");
                    keys = null;
                    break;
                }

                int arg_count = 0;
                while (value.Contains("{" + arg_count + "}"))
                {
                    arg_count++;
                }
                keys.Add(last_key, (arg_count, value));
            }

            sr.Close();
            sr.Dispose();

            file_stream.Close();
            file_stream.Dispose();

            if (keys?.Count == 0)
            {
                return null;
            }

            return keys;
        }

        public static bool testLanguageFiles(string ref_language)
        {
            var ref_keys = testFile(Path.Combine("lang", ref_language + ".txt"));
            if (ref_keys == null || ref_keys.Count == 0)
            {
                Logging.error("Reference language file " + ref_language + " is empty or invalid");
                return false;
            }
            bool success = true;
            foreach(var language in languages)
            {
                if(language == ref_language)
                {
                    continue;
                }
                var test_keys = testFile(Path.Combine("lang", language + ".txt"));
                if (test_keys == null || test_keys.Count == 0)
                {
                    Logging.error(language + " is empty or invalid");
                    success = false;
                    continue;
                }
                foreach (var ref_key in ref_keys)
                {
                    if(!test_keys.ContainsKey(ref_key.Key))
                    {
                        Logging.error(language + " error, missing key: " + ref_key.Key);
                        success = false;
                        continue;
                    }
                    if (ref_key.Value.localizedString != ""
                        && test_keys[ref_key.Key].localizedString == "")
                    {
                        Logging.error(language + " error, empty value for key: " + ref_key.Key);
                        success = false;
                        continue;
                    }
                    if (test_keys[ref_key.Key].argCount != ref_key.Value.argCount)
                    {
                        Logging.error(language + " error, invalid number of arguments for key " + ref_key.Key);
                        success = false;
                        continue;
                    }
                    if (test_keys[ref_key.Key].localizedString == ref_key.Value.localizedString)
                    {
                        var refValue = ref_key.Value.localizedString.ToLower();
                        if (refValue != "spixi"
                            && refValue != "..."
                            && refValue != ""
                            && refValue != "id"
                            && refValue != "min"
                            && refValue != "1 min")
                        {
                            Logging.warn(language + " warn, value is the same as reference value for key " + ref_key.Key + " = " + ref_key.Value.localizedString);
                        }
                    }
                }
            }
            return success;
        }
    }
}
