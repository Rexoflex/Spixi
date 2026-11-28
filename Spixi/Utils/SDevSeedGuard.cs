/* The dev seed harness runs ONE request at a time: seed light, seed heavy and "Remove seeded contacts" share the ONE gate
 * `Shared`. tryStart takes the gate with Interlocked.CompareExchange BEFORE any work is started; while a run holds it, a
 * request logs one fixed line, pushes the running request's in-progress text again, returns false at once and starts
 * nothing (no second Task.Run body). An accepted run pushes its in-progress text ("Seeding…" or "Removing…") first, then
 * the result sentence of the work, and frees the gate in a finally (never on a timer). A run that could not be started frees the gate before tryStart returns.
 * The result goes to the newest page that asked: a refused request replaces the push the result is sent to with its own.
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

        // null = free; else the in-progress text of the run that holds the gate (the flag and the text are one field)
        private string? current;
        // where the result goes: the push of the newest request that asked while the run held the gate
        private Action<string>? target;

        /// <summary>The in-progress text while a run holds the gate, else null.</summary>
        public string? inProgress => Volatile.Read(ref current);

        /// <summary>Starts the work on a pool thread when the gate is free; false (nothing started) while a run holds it.</summary>
        public bool tryStart(bool remove, Action<string> push, Func<string> work) => tryStart(remove, push, work, body => Task.Run(body));

        /// <summary>The same with the starter given (a test passes a starter that throws).</summary>
        internal bool tryStart(bool remove, Action<string> push, Func<string> work, Action<Action> start)
        {
            string text = remove ? RemovingText : SeedingText;
            string? held = Interlocked.CompareExchange(ref current, text, null);
            if (held != null)
            {
                Logging.info(RefusedLine);
                Volatile.Write(ref target, push);
                push(held);   // the page that asked shows the running request's text (a page loaded during the run had a count)
                return false;
            }
            Volatile.Write(ref target, push);
            try { start(() => run(text, push, work)); }
            catch { Volatile.Write(ref target, null); Volatile.Write(ref current, null); throw; }   // the starter failed, so the body never began: nothing else frees the gate
            return true;
        }

        private void run(string text, Action<string> push, Func<string> work)
        {
            try { push(text); string result = work(); (Volatile.Read(ref target) ?? push)(result); }
            finally { Volatile.Write(ref target, null); Volatile.Write(ref current, null); }
        }
    }
}
#endif
