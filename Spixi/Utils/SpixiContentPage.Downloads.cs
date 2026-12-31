using IXICore.Meta;
using System;

namespace SPIXI;

/* What the Downloads screen of the settings (SettingsPage) and the Downloads page (DownloadsPage) share. */
public partial class SpixiContentPage
{
    /* The file name of a download word. It comes from a PEER, and Open and Delete must act on exactly the file that the page showed. The page
     * sends it with encodeURIComponent, so it is taken from the RAW address and unescaped exactly ONE time (%xx only). The decoded address is
     * form-decoded ('+' is a space there): it is the fallback when the raw one does not start with the word, or when the unescape fails.
     * TransferManager.resolveDownloadPath still checks the result. */
    protected static string downloadNameFromUrl(string raw_url, string decoded_url, string prefix)
    {
        if (raw_url != null && raw_url.StartsWith(prefix, StringComparison.Ordinal))
        {
            try
            {
                return Uri.UnescapeDataString(raw_url.Substring(prefix.Length));
            }
            catch (Exception ex)
            {
                Logging.warn("Could not unescape a download file name: " + ex.GetType().Name);   // the type only: the message can hold the name
            }
        }
        return decoded_url.Substring(prefix.Length);
    }
}
