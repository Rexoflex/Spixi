/* The PURE state machine behind SConfirm (the native confirm before a destructive verb); the harness runs it
 * (scripts/csh/ConfirmGateTests.cs). No MAUI; one lock.
 *   · ONE confirm at a time: tryEnter gives a token (> 0), or 0 (refused: a confirm is up, or another Spixi alert is up).
 *   · Released ONLY by exit(token), when the dialog's own task completes (MAUI completes it on dismissal). There is
 *     NO time limit: the gate FAILS CLOSED. If a dialog task never completes, confirms answer "busy" (nothing
 *     destructive happens) and other alerts are dropped (a dropped OK / Cancel alert answers false = cancel) until
 *     the app starts again.
 *   · Other alerts are counted one by one (tryAlertOpened gives a token, alertClosed(token) takes it), so a late
 *     close of one alert can never uncount another. An unknown or repeated close is ignored. */
using System.Collections.Generic;

namespace SPIXI
{
    public sealed class ConfirmGate
    {
        private readonly object sync = new object();
        private long nextToken = 0;
        private long holder = 0;                                   // the confirm holding the gate (0 = none)
        private readonly HashSet<long> others = new HashSet<long>(); // other alerts on screen

        /** A token > 0 when this caller now holds the gate; 0 when refused (a confirm or another alert is up). */
        public long tryEnter()
        {
            lock (sync)
            {
                if (holder != 0 || others.Count > 0)
                {
                    return 0;
                }
                holder = ++nextToken;
                return holder;
            }
        }

        /** Releases the gate only for its holder (any other token is ignored). */
        public void exit(long token)
        {
            lock (sync)
            {
                if (token != 0 && token == holder)
                {
                    holder = 0;
                }
            }
        }

        /** True while a confirm holds the gate. */
        public bool isOpen
        {
            get { lock (sync) { return holder != 0; } }
        }

        /** The drop test and the count in ONE step — 0 while a confirm holds the gate (the alert must be
         *  dropped), else the alert's token for alertClosed. */
        public long tryAlertOpened()
        {
            lock (sync)
            {
                if (holder != 0)
                {
                    return 0;
                }
                long t = ++nextToken;
                others.Add(t);
                return t;
            }
        }

        public void alertClosed(long token)
        {
            lock (sync)
            {
                others.Remove(token);
            }
        }

        public bool othersOpen
        {
            get { lock (sync) { return others.Count > 0; } }
        }
    }
}
