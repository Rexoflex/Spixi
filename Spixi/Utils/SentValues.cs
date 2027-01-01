/* WHAT A DOCUMENT HAS GOT. A page that looks at its values at each tick asks here before it sends one: only a value that differs from the last
 * one goes out. The page empties it when it has a new document. Not safe for two threads: the caller locks the object around the question AND
 * the push.
 *
 * PURE: strings and a clock value in, no MAUI. Executed by scripts/csh/SentValuesTests.cs.
 */
using System;
using System.Collections.Generic;

namespace SPIXI
{
    public sealed class SentValues
    {
        private readonly Dictionary<string, (string value, long at)> sent = new Dictionary<string, (string value, long at)>(StringComparer.Ordinal);

        /** The document has this value already. */
        public bool holds(string what, string? value) => sent.TryGetValue(what, out var last) && last.value == (value ?? "");

        /** Remembers a value that goes out, or that needs no push. */
        public void note(string what, string? value, long nowMs = 0) => sent[what] = (value ?? "", nowMs);

        /** True = send it: the document has another value or none. The value counts as sent from here on. */
        public bool changed(string what, string? value)
        {
            if (holds(what, value)) return false;
            note(what, value);
            return true;
        }

        /** As `changed`, and true again when the last push is `everyMs` old: for a text that the page makes from the value and the time of the push. */
        public bool due(string what, string? value, long everyMs, long nowMs)
        {
            if (holds(what, value) && Math.Abs(nowMs - sent[what].at) < everyMs) return false;   // Abs: the clock of the device can go back
            note(what, value, nowMs);
            return true;
        }

        /** The next value goes out in any case. */
        public void forget(string what) => sent.Remove(what);

        /** A new document: it has nothing. */
        public void clear() => sent.Clear();
    }
}
