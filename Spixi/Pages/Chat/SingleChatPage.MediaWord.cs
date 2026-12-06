namespace SPIXI;

/* C#'s copy of "Load pictures and GIFs" changed while this chat page is alive (the Settings verb, with the switch
 * MediaWordFlags.Resend ON): the page sends its word again on the existing setCaps push, as onLoad does once per document.
 * The shell adds the caps of a list and never removes one, so a list of this one word changes only the media gate. */
public partial class SingleChatPage
{
    /** Sends mediaAutoOn / mediaAutoOff to this page's document; nothing with MediaAutoFlags.AutoWord OFF (the word is ""),
     *  for a page with no conversation, a torn-down page, or a page none of whose documents has run onLoad (selfAvatarDoc:
     *  onLoad sets it and sends its own setCaps, with the copy of that moment, in the same main-thread call). After a
     *  reload a new document may hear this word before its own onLoad list: both carry C#'s copy, the later one the newer.
     *  Main thread; never throws; a failure logs its TYPE only. */
    public void onMediaWordChanged()
    {
        try
        {
            string word = MediaAutoFlags.capWord(MediaAutoFlags.AutoWord, SPIXI.Meta.SAutoDownload.loadPictures);
            if (!isDisposed && friend != null && selfAvatarDoc && word.Length > 0) Utils.sendUiCommand(this, "setCaps", word);
        }
        catch (System.Exception e) { IXICore.Meta.Logging.warn("onMediaWordChanged failed: " + e.GetType().Name); }   // a type only
    }
}
