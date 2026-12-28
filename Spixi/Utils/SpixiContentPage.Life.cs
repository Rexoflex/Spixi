using IXICore.Meta;
using System;
using System.Linq;

namespace SPIXI;

/* The hidden WebViews (ImgurlFlags.TrimHook: MainApplication.OnTrimMemory) and the memory caches (MemoryFlags.CacheTrim)
 * at a trim. Main thread. And the teardown hook of a page (Dispose). */
public partial class SpixiContentPage
{
    /** The page is really gone: Dispose passed its on-stack guard (an overlay, a pushed page, a staged one). It can come more than one time. */
    protected virtual void onTornDown() { }

    private static volatile bool pinnedWide = true;   // relayoutPinnedOverlays: FALSE = a narrow window, each pinned page takes all of it

    /** Another page of the app lies over this open one: a pushed page (a mini app, the scanner, a payment) or an overlay above it. Chat info in
     *  its own column beside the conversation does not. Not known here: a modal page, and the ring of a call. Any thread. */
    internal static bool isCovered(SpixiContentPage page)
    {
        var top = Utils.navigationStackSnapshot().LastOrDefault();
        lock (preloadLock)
        {
            int at = overlayStack.FindLastIndex(o => o.target == page);
            return SeenGate.covered(top != null && top != page && top != overlayHost, pinnedWide, overlayStack.Skip(at < 0 ? overlayStack.Count : at + 1).Select(o => (o.closing, o.column)));
        }
    }

    protected volatile bool leftCovered = false;   // another page lay over this one when it left the screen
    private static long lastLeft;

    /** An open overlay leaves the stack (the caller holds preloadLock); FALSE = it left before. Two pages that go together: the lower one was
     *  not looked at in the blink between. */
    private static bool leaveStack(PreloadOp op)
    {
        bool covered = isCovered(op.target) || Environment.TickCount64 - lastLeft < 500;
        if (!overlayStack.Remove(op)) return false;
        lastLeft = Environment.TickCount64;
        op.target.leftCovered = covered;
        return true;
    }

#if ANDROID
    /** The trim hook's drop (TrimRules.drops; the caller read the switch). Returns the bits really dropped: 1 = the spare,
     *  2 = the parked page. A spare kept over a short sleep (Kept / Proving) counts as kept. */
    internal static int lifeTrim(int level, bool flagOn)
    {
        int dropped;
        lock (preloadLock)
        {
            bool kept = spareKeepOp != null && spareKeepOp == spareChatOp && (spareKeepState == SpareKeepRules.Kept || spareKeepState == SpareKeepRules.Proving);
            dropped = TrimRules.drops(flagOn, level, kept) & ((spareChatOp != null ? TrimRules.DropSpare : 0) | (parkedOverlay != null ? TrimRules.DropParked : 0));
        }
        if ((dropped & TrimRules.DropSpare) != 0) dropSpareChat("trim");   // the fixed word of TrimRules.Why (a literal: every drop site passes one)
        if ((dropped & TrimRules.DropParked) != 0) disposeParkedOverlay();
#if SPIXI_DEV_COEXIST
        Logging.info(TrimRules.line(level, dropped));   // dev build only (R5)
#endif
        return dropped;
    }

    /** MemoryFlags.CacheTrim, from the trim hook (BackgroundMemory.afterTrim): at BACKGROUND and above the app's own memory caches go;
     *  each refills on its next read. SharedItems' item list (resolve()'s answer for an open chat-info pane) is not one of
     *  them: nothing refills it. Each drop runs under its owner's lock or on a concurrent map, so a reader on another thread
     *  sees a miss and refills. Main thread; never throws. Returns the number of drops that ran (0 = switch OFF or below
     *  BACKGROUND: nothing is touched). */
    internal static int cacheTrim(int level)
    {
        if (!CacheTrimRules.drops(MemoryFlags.CacheTrim, level)) return 0;
        int ran = 0;
        try
        {
            foreach (string key in localizedHtmlCache.Keys)   // Keys is a snapshot copy
            {
                if (!CacheTrimRules.keepShell(key)) localizedHtmlCache.TryRemove(key, out _);
            }
            ran++;
        }
        catch (Exception) { }
        try { SharedItems.dropThumbs(); ran++; } catch (Exception) { }
        try { SingleChatPage.dropThumbs(); ran++; } catch (Exception) { }
        try { Utils.dropImageUris(); ran++; } catch (Exception) { }
#if SPIXI_DEV_COEXIST
        P1Perf.line("cachetrim level=" + level + " drops=" + ran);   // dev build only (R5)
#endif
        return ran;
    }
#endif
}
