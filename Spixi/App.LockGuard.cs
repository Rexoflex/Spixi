using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using SPIXI;
using System;
using System.Threading.Tasks;

namespace Spixi;

/* A LOCK THAT COULD NOT BE SHOWN IS TRIED AGAIN. presentAppLock answers FALSE when no lock is coming; the latch and the opaque cover stay
 * up. At most LockGuardRules.MaxShowAgain new tries in a row, ShowAgainMs apart, only in the foreground. After the last one the app STAYS
 * COVERED (a plain dark screen with no password field): the next return to the app starts a new count (Windows: each activation of the
 * window tries once, sweepStrandedCover), and a restart shows the start lock.
 * Nothing here clears the latch or drops the cover. Main thread. */
public partial class App
{
    private int lockShowTries = 0;

    /** TRUE while OnResume decides about the lock: the app is in front again, and no message counts as seen before that decision. */
    public static volatile bool returning = false;
    private void returnBegins() { returning = true; if (!Dispatcher.Dispatch(() => returning = false)) returning = false; }   // the queue runs it after OnResume

    private static bool lockInReach() => SpixiContentPage.liveLockPage() != null || SpixiContentPage.isLockStaging();

    private void showAppLock(string cycleName)
    {
        lockShowTries = 0;
        if (!presentAppLock(cycleName)) retryAppLock(cycleName);
    }

    private void retryAppLock(string cycleName)
    {
        if (!LockGuardRules.showAgain(lockShowTries, isLockScreenActive))
        {
            Logging.error("retryAppLock(" + cycleName + "): no new try - an app that is locked stays covered.");
            return;
        }
        lockShowTries++;
        Task.Delay(LockGuardRules.ShowAgainMs).ContinueWith(_ => MainThread.BeginInvokeOnMainThread(() =>
        {
            if (isLockScreenActive && isInForeground && !lockInReach() && !presentAppLock(cycleName)) retryAppLock(cycleName);
        }));
    }

    /** The cover's 8 s belt asks this, each time it looks. TRUE = the app counts as locked: the cover stays, and with no lock in reach (a
     *  show that never arrived, or a Settings lock over the cover that is closed now) a try that is left is used. */
    public bool holdLockCover()
    {
        if (!lockInReach() && LockGuardRules.showAgain(lockShowTries, isLockScreenActive)) retryAppLock("cover-relock");
        return isLockScreenActive;
    }

    /** OnResume, phones and Mac: the app counts as locked and no lock is there. TRUE = a lock is on its way again. Windows has sweepStrandedCover. */
    private bool relockIfLost()
    {
        if (!locksOnBackground || !LockGuardRules.lockLost(isLockScreenActive, lockInReach(), (DateTime.Now - lastLockPresentAt).TotalSeconds, LOCK_PRESENT_GRACE_SECONDS)) return false;
        showAppLock("resume-relock");
        return true;
    }
}
