using System;
using System.Collections.Generic;

namespace SPIXI;

/* A CHAT COUNTS AS READ ONLY WHEN IT WAS ON THE SCREEN. A chat page loads its messages while it is still hidden; what "read" does (the unread
 * count, the read mark and the receipt of each row, the notifications of the chat) waits here until the page was on the screen one time, with
 * the app in front and no app lock up. From then on nothing waits. A page that is closed before that did nothing.
 * Pure (tests: scripts/csh/RevFix12Tests.cs). Any thread: a step is held or it runs, never both and never none. */
public sealed class SeenGate
{
    private readonly object gate = new object();
    private readonly HashSet<string> keys = new HashSet<string>(StringComparer.Ordinal);
    private List<Action>? held = new List<Action>();   // null = the page was seen

    public bool isSeen { get { lock (gate) { return held == null; } } }

    /** TRUE = the step waits (a second one with the same key is dropped); FALSE = the page was seen: the caller does it now. */
    public bool hold(string key, Action step)
    {
        lock (gate)
        {
            if (held == null) return false;
            if (keys.Add(key)) held.Add(step);
            return true;
        }
    }

    /** The steps that waited, in order, one time: at the first call with TRUE (the user can see the page). Else empty. */
    public List<Action> open(bool onScreen)
    {
        lock (gate)
        {
            if (held == null || !onScreen) return new List<Action>();
            List<Action> now = held;
            held = null;
            keys.Clear();
            return now;
        }
    }

    /** Can the user look at a page of the app: the app is in front and no app lock is up or on its way. */
    public static bool canLook(bool inFront, bool locked) => inFront && !locked;
}
