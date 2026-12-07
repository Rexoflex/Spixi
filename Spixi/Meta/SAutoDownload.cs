using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;

namespace SPIXI.Meta
{
    /// <summary>
    /// ★ S11 C (#1262, Damir: Settings › Privacy, default OFF): the photo AUTO-DOWNLOAD setting and C#'s copy of
    /// "Load pictures and GIFs". The copy is the source of truth: the Settings page and the chat pages are told it as
    /// the cap word mediaAutoOn / mediaAutoOff (each behind its own switch: MediaWordFlags, MediaAutoFlags), and the
    /// `:0|1` tail of the `ixian:photoAutoDl:` verb writes it — the user's flip of the Settings row, or that word sent
    /// back by a pick; the shell's own key `spixi.media.autoload` rides the tail only when C# sent no word. So C#
    /// never auto-downloads while the user has pictures off. Two FIXED keys, no address, no content (the standing gate
    /// rule). The SChatPrefs shape: a Preferences failure is logged by TYPE and falls back to the default (OFF / on),
    /// never throws into the offer path; loadPicturesRead gives null in its place, for a caller that must fail closed.
    /// Cleared by the account wipe (Preferences.Default.Clear). The decision itself is S11ChatRules.shouldAutoDownload.
    /// </summary>
    public static class SAutoDownload
    {
        private const string KEY_SETTING = "photoAutoDownload";       // "off" | "wifi" | "always" (absent = off)
        private const string KEY_LOAD_PICTURES = "photoAutoDlLoadPictures";   // the mirror (absent = on, the chat default)

        public static string setting
        {
            get
            {
                try
                {
                    return S11ChatRules.normalizeAutoDownload(Preferences.Default.Get(KEY_SETTING, S11ChatRules.AutoOff));
                }
                catch (Exception e)
                {
                    Logging.error("SAutoDownload.setting get failed: " + e.GetType().Name);
                    return S11ChatRules.AutoOff;
                }
            }
            set
            {
                try
                {
                    Preferences.Default.Set(KEY_SETTING, S11ChatRules.normalizeAutoDownload(value));
                }
                catch (Exception e)
                {
                    Logging.error("SAutoDownload.setting set failed: " + e.GetType().Name);
                }
            }
        }

        public static bool loadPictures
        {
            get
            {
                try
                {
                    return Preferences.Default.Get(KEY_LOAD_PICTURES, true);
                }
                catch (Exception e)
                {
                    Logging.error("SAutoDownload.loadPictures get failed: " + e.GetType().Name);
                    return true;
                }
            }
            set
            {
                try
                {
                    Preferences.Default.Set(KEY_LOAD_PICTURES, value);
                }
                catch (Exception e)
                {
                    Logging.error("SAutoDownload.loadPictures set failed: " + e.GetType().Name);
                }
            }
        }

        /// <summary>The copy, or null when the read throws (logged by TYPE): unknown, for a caller that fails closed.</summary>
        public static bool? loadPicturesRead
        {
            get
            {
                try
                {
                    return Preferences.Default.Get(KEY_LOAD_PICTURES, true);
                }
                catch (Exception e)
                {
                    Logging.error("SAutoDownload.loadPicturesRead get failed: " + e.GetType().Name);
                    return null;
                }
            }
        }
    }
}
