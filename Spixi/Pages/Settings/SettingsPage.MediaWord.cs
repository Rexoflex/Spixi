using SPIXI.Meta;

namespace SPIXI;

/* The Settings page's half of C#'s word for "Load pictures and GIFs" (C#'s copy in SAutoDownload is the one source of
 * truth). No new `ixian:` verb name, push name or `spixi.*` key: one more fixed word on the page's existing setCaps list.
 *   · SettingsWord ON: the list of onLoad carries mediaAutoOn / mediaAutoOff, so the Privacy row shows C#'s copy and a
 *     pick sends that copy back; a parked page gets the word of a new read each time it is shown (resendSettingsWord).
 *     OFF = no word at either place: the page reads its own stored key.
 *   · Resend ON: when the `ixian:photoAutoDl:` verb changes the copy, every open chat page is told its word again. OFF =
 *     an open chat page keeps the word of its load.
 *   · Fail closed: a read of the copy that failed (null) is Off in both words (MediaWordFlags.settingsWord / resendWord):
 *     no word says On unless a read said On, so a pick cannot raise the copy. */
public partial class SettingsPage
{
    /** The word for this page's setCaps list; "" with the switch OFF; Off when the copy cannot be read. */
    private static string mediaWordCap() => MediaWordFlags.settingsWord(MediaWordFlags.SettingsWord, SAutoDownload.loadPicturesRead);

    /** A parked page is shown again (onRepresentedNative, no onLoad): its document gets the word of a NEW read of the
     *  copy, as a list of that one word on the existing setCaps push. Without it the document keeps the word of its load
     *  for the life of the process: an On that another Settings document has set Off since (a pick would send that On
     *  back and raise the copy), or the Off of one failed read. "" (the switch OFF) sends nothing: the old path. The
     *  shell takes the row's word from the list and no other cap comes with it. Main thread; never throws: a failure
     *  here logs its TYPE only; a failure inside Utils.sendUiCommand is caught and logged by that method itself (inherited). */
    private void resendSettingsWord()
    {
        try
        {
            string word = mediaWordCap();
            if (word.Length > 0) Utils.sendUiCommand(this, "setCaps", word);
        }
        catch (System.Exception e) { IXICore.Meta.Logging.warn("resendSettingsWord failed: " + e.GetType().Name); }   // a type only
    }

    /** The one write of the copy by the Settings verb: read, write, read back, then the ONE word of
     *  MediaWordFlags.resendWord goes to every chat page, which sends it and never reads the copy itself. "" = no page is
     *  told: the switch MediaWordFlags.Resend OFF, the switch MediaAutoFlags.AutoWord OFF (the chat pages have no word at
     *  all), or two known reads that agree (the value did not change, or the write failed). With Resend OFF the two reads
     *  still run (on a throwing store one log line each, two at most) and nothing is sent. Main thread (the verb runs in
     *  the WebView's Navigating handler); each chat page catches its own failure. */
    private static void writeLoadPictures(bool value)
    {
        bool? before = SAutoDownload.loadPicturesRead;
        SAutoDownload.loadPictures = value;
        string word = MediaWordFlags.resendWord(MediaWordFlags.Resend, before, SAutoDownload.loadPicturesRead, MediaAutoFlags.AutoWord);
        if (word.Length > 0) foreach (var chat_page in Utils.getChatPages()) chat_page.onMediaWordChanged(word);
    }
}
