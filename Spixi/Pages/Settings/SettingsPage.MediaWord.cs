using SPIXI.Meta;

namespace SPIXI;

/* The Settings page's half of C#'s word for "Load pictures and GIFs" (C#'s copy in SAutoDownload is the one source of
 * truth). No new `ixian:` verb name, push name or `spixi.*` key: one more fixed word on the page's existing setCaps list,
 * and the existing setCaps push of the chat pages sent again.
 *   · SettingsWord ON: the list carries mediaAutoOn / mediaAutoOff, so the Privacy row shows C#'s copy and a pick in the
 *     auto-download sheet sends that copy back; OFF = no word, the shell reads its own stored key as before.
 *   · Resend ON: when the `ixian:photoAutoDl:` verb changes the copy, every open chat page is told its word again, so an
 *     Off closes a conversation that is already open; OFF = an open chat page keeps the word of its load.
 *   · Fail closed: the copy is read with SAutoDownload.loadPicturesRead, and a read that failed (null) is Off in both
 *     words (MediaWordFlags.settingsWord / resendWord): no word says On unless a read said On, so a pick cannot raise the copy.
 *   · The verb's one bit (`:0|1`) is stored as before, and its read-back is the only thing an open chat page is told (one
 *     of two fixed words); nothing else of the page leaves the handler. This file has no log call of its own. */
public partial class SettingsPage
{
    /** The word for this page's setCaps list; "" with the switch OFF; Off when the copy cannot be read. */
    private static string mediaWordCap() => MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead);

    /** The one write of the copy by the Settings verb: read, write, read back, then the ONE word of
     *  MediaWordFlags.resendWord goes to every chat page, which sends it and never reads the copy itself. "" = no page is
     *  told (two known reads that agree: the value did not change, or the write failed). Main thread (the verb runs in the
     *  WebView's Navigating handler); each chat page catches its own failure. */
    private static void writeLoadPictures(bool value)
    {
        bool? before = SAutoDownload.loadPicturesRead;
        SAutoDownload.loadPictures = value;
        string word = MediaWordFlags.resendWord(MediaWordFlags.Resend, before, SAutoDownload.loadPicturesRead, MediaAutoFlags.AutoWord);
        if (word.Length > 0) foreach (var chat_page in Utils.getChatPages()) chat_page.onMediaWordChanged(word);
    }
}
