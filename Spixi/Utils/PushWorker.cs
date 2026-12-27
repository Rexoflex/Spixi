/* One thread for every call into the push SDK (Android: SPushService). The SDK makes a call wait for its own start and for one of its two web threads, and
 * on a line that gives no answer that can last for minutes. So nobody else waits for it: the main thread and the start of the node only leave the call here.
 *   Order: the calls run one at a time, in the order in which they were asked.
 *   Lock: `waiting` guards the list only; no call and no log line runs under it.
 *   A call with `fresh` ms is asked again and again (the sweep of a tick): one that waits is enough, and it is dropped when nobody asked for it within the
 *   last `fresh` ms, so a sweep from before a long wait cannot take a notification that came after it.
 *   A call that has not come back after `lateMs` is named in the log, once in a process, and again when it comes back.
 * The thread ends with the process; what waits then is lost, so the next start must ask for it again. No Android type: scripts/csh/PushWorkerTests.cs runs it. */
using System;
using System.Collections.Generic;
using System.Threading;

namespace SPIXI;

public sealed class PushWorker
{
    private sealed class Ask
    {
        public string name = "";
        public Action call = () => { };
        public long at, fresh;
    }

    private readonly List<Ask> waiting = new();
    private readonly Action<string> say;
    private readonly int lateMs;
    private readonly Func<long> now;
    private Thread? thread;
    private int lateSaid;

    public PushWorker(Action<string> say, int lateMs = 5000, Func<long>? now = null)
    {
        this.say = say;
        this.lateMs = lateMs;
        this.now = now ?? (() => Environment.TickCount64);
    }

    /** true: the call is left with the worker, and the caller returns at once. false: this IS the worker, and the caller goes on with its own body.
     *  Never waits, never throws. `name` is a fixed word for the log. */
    public bool toWorker(string name, Action call, long fresh = 0)
    {
        if (Thread.CurrentThread == Volatile.Read(ref thread)) return false;
        lock (waiting)
        {
            Ask? same = fresh > 0 ? waiting.Find(a => a.name == name) : null;
            if (same != null) same.at = now();
            else waiting.Add(new Ask { name = name, call = call, at = now(), fresh = fresh });
            Monitor.Pulse(waiting);
            if (thread != null) return true;
            Thread made = new(run) { IsBackground = true, Name = "push" };
            Volatile.Write(ref thread, made);
            try { made.Start(); }
            catch (Exception) { Volatile.Write(ref thread, null); }   // no memory for a thread: the next call tries again
        }
        return true;
    }

    private void run()
    {
        while (true)
        {
            Ask ask;
            lock (waiting)
            {
                while (waiting.Count == 0) Monitor.Wait(waiting);
                ask = waiting[0];
                waiting.RemoveAt(0);
                if (ask.fresh > 0 && now() - ask.at > ask.fresh) continue;
            }
            long from = now();
            bool late = false;
            try
            {
                using Timer mark = new(_ =>
                {
                    if (Interlocked.Exchange(ref lateSaid, 1) != 0) return;
                    late = true;
                    log("push waits: \"" + ask.name + "\" has not come back after " + lateMs + " ms; the app goes on without it");
                }, null, lateMs, Timeout.Infinite);
                ask.call();
            }
            catch (Exception e) { log("push: \"" + ask.name + "\" failed: " + e.GetType().Name); }
            if (late) log("push goes on: \"" + ask.name + "\" came back after " + (now() - from) + " ms");
        }
    }

    private void log(string line)
    {
        try { say(line); } catch (Exception) { }
    }
}
