namespace SPIXI;

/* C#'s copy of "Load pictures and GIFs" changed while this chat page is alive (the Settings verb, with the switch
 * MediaWordFlags.Resend ON): the page sends the word it is given on the existing setCaps push, as onLoad does once per
 * document. The shell adds the caps of a list and never removes one, so a list of this one word changes only the media gate. */
public partial class SingleChatPage
{
    /** Sends `word` (",mediaAutoOn" / ",mediaAutoOff": the ONE word of MediaWordFlags.resendWord, computed by the Settings
     *  page) to this page's document; the copy is not read here. Nothing for "" (no word), for a page with no conversation,
     *  a torn-down page, or a page none of whose documents has run onLoad (selfAvatarDoc = "a document of this page ran
     *  onLoad": onLoad sets it and sends its own setCaps in the same main-thread call, and it is never reset — so after a
     *  reload the new document may hear this word before its own onLoad list, which then carries the copy as onLoad reads it).
     *  Main thread; never throws: a failure here logs its TYPE only; a failure inside Utils.sendUiCommand is caught and
     *  logged by that method itself (inherited). */
    public void onMediaWordChanged(string word)
    {
        try
        {
            if (!isDisposed && friend != null && selfAvatarDoc && word.Length > 0) Utils.sendUiCommand(this, "setCaps", word);
        }
        catch (System.Exception e) { IXICore.Meta.Logging.warn("onMediaWordChanged failed: " + e.GetType().Name); }   // a type only
    }
}
