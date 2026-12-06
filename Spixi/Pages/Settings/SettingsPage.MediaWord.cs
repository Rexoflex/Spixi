using SPIXI.Meta;

namespace SPIXI;

/* The Settings page's half of C#'s word for "Load pictures and GIFs" (C#'s copy in SAutoDownload is the one source of
 * truth). No new `ixian:` verb name, push name or `spixi.*` key: one more fixed word on the page's existing setCaps list,
 * that word alone on the same push each time a parked page is shown again, and the existing setCaps push of the chat
 * pages sent again.
 *   · SettingsWord ON: the list of onLoad carries mediaAutoOn / mediaAutoOff, so the Privacy row shows C#'s copy and a
 *     pick in the auto-download sheet sends that copy back. A parked page is shown again WITHOUT onLoad, so every
 *     re-present sends the word of a new read (resendSettingsWord): the row never keeps the word of its load. OFF = no
 *     word at either place, the shell reads its own stored key as before.
 *   · Resend ON: when the `ixian:photoAutoDl:` verb changes the copy, every open chat page is told its word again, so an
 *     Off closes a conversation that is already open; OFF = an open chat page keeps the word of its load.
 *   · Fail closed: the copy is read with SAutoDownload.loadPicturesRead, and a read that failed (null) is Off in both
 *     words (MediaWordFlags.settingsWord / resendWord): no word says On unless a read said On, so a pick cannot raise the copy.
 *   · The verb's one bit (`:0|1`) is stored as before, and its read-back is the only thing an open chat page is told (one
 *     of two fixed words); nothing else of the page leaves the handler. The one log call of this file holds a fixed text
 *     and an exception TYPE. */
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
