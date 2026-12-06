using SPIXI.Meta;

namespace SPIXI;

/* The Settings page's half of C#'s word for "Load pictures and GIFs" (SAutoDownload.loadPictures is the one source of
 * truth). No verb, push name or key: one more fixed word on the page's existing setCaps list, and the existing setCaps
 * push of the chat pages sent again.
 *   · SettingsWord ON: the list carries mediaAutoOn / mediaAutoOff, so the Privacy row shows C#'s copy and a pick in the
 *     auto-download sheet sends that copy back; OFF = no word, the shell reads its own stored key as before.
 *   · Resend ON: when the `ixian:photoAutoDl:` verb changes the copy, every open chat page is told its word again, so an
 *     Off closes a conversation that is already open; OFF = an open chat page keeps the word of its load.
 *   · Nothing is logged here; no value of the page reaches a file, a key name or another page. */
public partial class SettingsPage
{
    /** The word for this page's setCaps list; "" with the switch OFF. */
    private static string mediaWordCap() => MediaAutoFlags.capWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPictures);

    /** The one write of the copy by the Settings verb. The copy is read back after the write (a failed write changes
     *  nothing and tells no page). Main thread (the verb runs in the WebView's Navigating handler); each chat page
     *  catches its own failure. */
    private static void writeLoadPictures(bool value)
    {
        bool before = SAutoDownload.loadPictures;
        SAutoDownload.loadPictures = value;
        if (MediaWordFlags.resendWord(MediaWordFlags.Resend, before, SAutoDownload.loadPictures, MediaAutoFlags.AutoWord).Length == 0) return;
        foreach (var chat_page in Utils.getChatPages()) chat_page.onMediaWordChanged();
    }
}
