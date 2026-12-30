using IXICore.Meta;
using Microsoft.Maui.Storage;
using System;
using System.Collections.Generic;
using System.Linq;

namespace SPIXI;

/* A CHAT COUNTS AS READ ONLY WHEN IT WAS ON THE SCREEN. What "read" does (the unread count, the read mark and the receipt of each row, the
 * notifications of the chat) waits here until the user can look at the page: it was presented, the app is in front, no app lock is up. A page
 * that is closed before that did nothing. `away` (SeenNowFlags): the user looked at the page before and cannot now; the step waits for the
 * next look. Without it one look is enough for as long as the page lives.
 * Pure (tests: scripts/csh/RevFix12Tests.cs, RevFix6Tests.cs). Any thread: a step is held or it runs, never both and never none. */
public sealed class SeenGate
{
    private readonly object gate = new object();
    private readonly HashSet<string> keys = new HashSet<string>(StringComparer.Ordinal);
    private List<Action> held = new List<Action>();
    private bool seen;

    public bool isSeen { get { lock (gate) { return seen; } } }

    /** TRUE = the step waits (a second one with the same key is dropped); FALSE = the user looks at the page: the caller does it now. */
    public bool hold(string key, Action step, bool away = false)
    {
        lock (gate)
        {
            if (seen && !away) return false;
            if (keys.Add(key)) held.Add(step);
            return true;
        }
    }

    /** The steps that waited, in order, one time: at a call with TRUE (the user can see the page). Else empty. */
    public List<Action> open(bool onScreen)
    {
        lock (gate)
        {
            if (!onScreen) return new List<Action>();
            List<Action> now = held;
            seen = true;
            held = new List<Action>();
            keys.Clear();
            return now;
        }
    }

    /** Can the user look at a page of the app: the app is in front and no app lock is up or on its way. */
    public static bool canLook(bool inFront, bool locked) => inFront && !locked;

    /** Does something lie over an open page: a pushed page, or an overlay above it (`above`) that is not on its way out. Chat info in its own
     *  column (2) beside the conversation covers nothing while the window is wide. */
    public static bool covered(bool pushedOver, bool wide, IEnumerable<(bool closing, int column)> above) => pushedOver || above.Any(o => !o.closing && !(o.column == 2 && wide));

    /** The notices of the iPhone and the Mac at a tick: which rows go. A call row stays until its chat is open. A message row goes when nothing is
     *  unread in any chat that it can stand for, or when its contact is gone; the row of a contact request (it counts nothing) stays until the
     *  request is answered. Which chats: SNotificationPrefs.rowGoes. */
    public static bool noticeGoes(bool call, bool known, bool approved, int unread) => !call && unread == 0 && (!known || approved);
}

/* One switch; OFF = a chat that was seen one time takes each later message as read while the app is in front, and what came while it was away
 * stays unread until the chat is opened again. Absent = ON; a stored 0 acts only in dev mode (S16PassRules.effectiveFlag); a store that throws
 * keeps it ON. Read once, by SpixiFlags.init; the one [FLAGS] line holds fixed words and 0|1 only. */
public static class SeenNowFlags
{
    public const string Key = "flagSeenNow";
    public static bool On { get; private set; } = true;

    internal static void read()
    {
        try { On = S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(Key, 1)); } catch (Exception) { On = true; }
        try { Logging.info(flagsLine(On)); } catch (Exception) { }
    }

    public static string flagsLine(bool on) => "[FLAGS] seennow on=" + (on ? 1 : 0);
}
