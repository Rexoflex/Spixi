/* The PURE half of three native security rules. No MAUI, no Core type, no disk: the harness runs every rule
 * (scripts/csh/S15SecTests.cs). The call sites are MAUI- or platform-bound and are pinned by
 * scripts/pins-s15/b-native.mjs:
 *   · App.xaml.cs consumeOwnIntentSuppression / ownIntentFresh ask ownIntentWithinWindow;
 *   · Platforms/Windows/SDesktopIdle.idleFor asks idleFromTicks (and returns IdleUnknown from its catch); its loop
 *     asks idleLockDue (one lock per unknown streak);
 *   · Pages/Dev/DevPage.onSendLog asks devLogExportAllowed with the "devMode" preference. */
using System;

namespace SPIXI
{
    public static class S15SecRules
    {
        /* The window in which the app's OWN picker / save intent suppresses the resume lock. It exists only for the round
         * trip of that intent, and a pick or a save takes seconds; about 60 s covers a slow pick (a cloud provider, a
         * folder walk). One-shot, and consumed on every resume. */
        public const int OwnIntentWindowSeconds = 60;

        /** The stamp's age suppresses the resume lock only inside the window. A NEGATIVE age (the clock moved backwards)
         *  never does. */
        public static bool ownIntentWithinWindow(TimeSpan age)
        {
            return age.TotalSeconds >= 0 && age.TotalSeconds < OwnIntentWindowSeconds;
        }

        /* The idle value when the session's last input cannot be read. It is the LARGEST span, so it
         * satisfies every clamped idle window (SDesktopIdle: 1 min … 24 h) — an unknown idle FAILS CLOSED for the lock. */
        public static readonly TimeSpan IdleUnknown = TimeSpan.MaxValue;

        /** Idle time from GetLastInputInfo's result. Both ticks are 32-bit counters that wrap at ~49.7 days; the
         *  UNCHECKED subtraction keeps the difference right on either side of the wrap. A failed call → IdleUnknown. */
        public static TimeSpan idleFromTicks(bool callSucceeded, uint nowTick, uint lastInputTick)
        {
            if (!callSucceeded)
            {
                return IdleUnknown;
            }
            uint delta = unchecked(nowTick - lastInputTick);
            return TimeSpan.FromMilliseconds(delta);
        }

        /* fail-closed must not become "relock every poll". When GetLastInputInfo keeps
         * failing, every poll reads IdleUnknown — and the watcher re-locked 30 s after each unlock. The unknown leg now locks
         * ONCE per unknown streak: once an unknown read has caused a lock, or has been seen while the lock is up (the user
         * then unlocks), further unknown reads count as NOT idle until a read SUCCEEDS (which ends the streak). The
         * wall-clock gap leg (sleep / hibernate) is untouched and still locks on its own. `unknownSpent` is the watcher's
         * one piece of state; this rule is the whole decision (SDesktopIdle only reads the inputs and acts). */
        public static bool idleLockDue(TimeSpan idle, TimeSpan gap, TimeSpan window, bool lockEnabled, bool lockActive,
            ref bool unknownSpent)
        {
            bool unknown = idle == IdleUnknown;
            if (!unknown)
            {
                unknownSpent = false;                    // a successful read ends the streak
            }
            else if (lockActive)
            {
                unknownSpent = true;                     // the streak's lock is (already) up; after the unlock it does not return
            }
            bool slept = sleptLeg(gap, window);
            bool untouched = unknown ? !unknownSpent : idle >= window;
            bool due = lockEnabled && !lockActive && (slept || untouched);
            if (due && unknown)
            {
                unknownSpent = true;                     // this lock is the streak's one lock
            }
            return due;
        }

        /** The wall-clock leg — far more real time between two polls than the window means the process was frozen
         *  (sleep, hibernate). A clock moved BACKWARDS (negative gap) never satisfies it. */
        public static bool sleptLeg(TimeSpan gap, TimeSpan window)
        {
            return gap >= TimeSpan.Zero && gap >= window;
        }

        /** The application log leaves the device only from dev mode. The ten-tap gate lives in the home shell; its
         *  C# record is the "devMode" preference (HomePage ixian:enableDevMode / ixian:disableDevMode), read by the caller. */
        public static bool devLogExportAllowed(bool devMode)
        {
            return devMode;
        }
    }
}
