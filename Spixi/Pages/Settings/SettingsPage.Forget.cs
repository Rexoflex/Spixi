using IXICore.Meta;
using System;

namespace SPIXI
{
    /* What Delete account and Delete all histories take along beside the files and the stores: what this process still holds of the chats, and
     * (Delete account only) the copies in the app's cache. A step that fails is logged by its type and stops nothing. */
    public partial class SettingsPage
    {
        /** The kept voice recordings, the lists of shared files, the previews, the senders and the owners of the downloads, the avatars. */
        private static void forgetChatsInMemory()
        {
            foreach (Action step in new Action[] { () => VoIP.VoiceClips.forget(null), SharedItems.clear, DownloadsIndex.clear, Meta.SFileOwners.clear, S11MediaRules.offerPreviews.clear, SingleChatPage.dropThumbs, Utils.dropImageUris })
            {
                try { step(); } catch (Exception ex) { Logging.error("wipe: a memory store threw: " + ex.GetType().Name); }
            }
        }

        /** Android: MAUI's picker takes the external cache folder while the manifest has WRITE_EXTERNAL_STORAGE, else the internal one; Share
         *  takes the internal one. The other three platforms make no such copy. */
        private static void forgetCacheCopies()
        {
#if ANDROID
            foreach (Func<Java.IO.File?> folder in new Func<Java.IO.File?>[] { () => Android.App.Application.Context.CacheDir, () => Android.App.Application.Context.ExternalCacheDir })
            {
                try { WipeRest.cacheCopies(folder()?.AbsolutePath, type => Logging.error("wipe: a cache folder threw: " + type)); }
                catch (Exception ex) { Logging.error("wipe: no cache folder: " + ex.GetType().Name); }
            }
#endif
        }
    }
}
