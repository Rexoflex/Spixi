/* The dev seed harness runs ONE request at a time: seed light, seed heavy and "Remove seeded contacts" share the ONE gate
 * `Shared`. The gate's state (the running request's text and the page that gets the result) changes only under ONE lock,
 * and only the state steps hold it (never the work). tryStart takes the gate BEFORE any work is started; while a run holds
 * it, a request logs one fixed line, pushes the running request's in-progress text, returns false at once and starts
 * nothing (no second Task.Run body). An accepted run pushes its in-progress text ("Seeding…" or "Removing…") first; at its
 * end, in a finally (never on a timer), it frees the gate and pushes the result sentence to the newest page that asked: a
 * refused request, or a page that loaded during the run (watch), takes the result from the page before it. A run that
 * could not be started frees the gate before tryStart returns.
 * The class holds no Core or MAUI call: the caller passes the push (SettingsPage: the setDevSeed push) and the work
 * (SDevSeed.seed / unseed), so scripts/csh/DevSeedGuardTests.cs runs this file as it is.
 * Compiled only under SPIXI_DEV_COEXIST, like SDevSeed.cs: a store build has no gate, no seed and no verbs. */
#if SPIXI_DEV_COEXIST
using IXICore.Meta;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace SPIXI
{
    public sealed class SDevSeedGuard
    {
        public const string SeedingText = "Seeding…";
        public const string RemovingText = "Removing…";
        public const string RefusedLine = "[DEVSEED] a run is in progress: the request is ignored";

        /// <summary>The one gate of the app (SettingsPage.handleDevSeedVerb is its only caller).</summary>
        public static readonly SDevSeedGuard Shared = new SDevSeedGuard();

        private readonly object state = new object();
        // null = free; else the in-progress text of the run that holds the gate
        private string? current;
        // where the result goes: the push of the newest request that asked while the run held the gate
        private Action<string>? target;

        /// <summary>The in-progress text while a run holds the gate, else null.</summary>
        public string? inProgress { get { lock (state) return current; } }

        /// <summary>A page that loads during a run: it becomes the page that gets the result. Returns the in-progress text, else null.</summary>
        public string? watch(Action<string> push)
        {
            lock (state)
            {
                if (current != null) target = push;
                return current;
            }
        }

        /// <summary>Starts the work on a pool thread when the gate is free; false (nothing started) while a run holds it.</summary>
        public bool tryStart(bool remove, Action<string> push, Func<string> work) => tryStart(remove, push, work, body => Task.Run(body));

        /// <summary>The same with the starter given (a test passes a starter that throws).</summary>
        internal bool tryStart(bool remove, Action<string> push, Func<string> work, Action<Action> start)
        {
            string text = remove ? RemovingText : SeedingText;
            string? held;
            lock (state)
            {
                held = current;
                if (held == null) current = text;
                target = push;
            }
            if (held != null)
            {
                Logging.info(RefusedLine);
                push(held);   // the page that asked shows the running request's text (a page loaded during the run had a count)
                return false;
            }
            try { start(() => run(text, push, work)); }
            catch { lock (state) { target = null; current = null; } throw; }   // the starter failed, so the body never began: nothing else frees the gate
            return true;
        }

        private void run(string text, Action<string> push, Func<string> work)
        {
            string? result = null;
            try { push(text); result = work(); }
            finally
            {
                lock (state)
                {
                    Action<string>? to = target;
                    target = null;
                    current = null;
                    if (result != null) (to ?? push)(result);   // under the lock: a request after this one finds the gate free
                }
            }
        }
    }
}
#endif
