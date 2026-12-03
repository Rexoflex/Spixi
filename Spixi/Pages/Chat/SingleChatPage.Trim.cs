namespace SPIXI;

/* The chat page's preview caches at a trim (MemoryFlags.CacheTrim; SpixiContentPage.cacheTrim, Android, main thread).
 * Each refills on its next read: the store on disk or a decode. A preview already shown is held by its document. */
public partial class SingleChatPage
{
    /** Each cache under its owner's lock: the two LRUs through clear(), the data-URI cache and its order together under
     *  chatThumbLock (the order queue stays the key list of the cache). */
    internal static void dropThumbs()
    {
        chatThumbLru.clear();
        mediaThumbOld.clear();
        lock (chatThumbLock)
        {
            chatThumbCache.Clear();
            chatThumbOrder.Clear();
        }
    }
}
