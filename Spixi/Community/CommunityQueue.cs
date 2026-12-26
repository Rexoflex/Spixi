/* The ONE queue of a community contact: its jobs run one after the other on a pool thread, never on the thread that asks. */
using IXICore.Meta;
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace SPIXI;

sealed class CommunityQueue
{
    private static readonly ConcurrentDictionary<string, CommunityQueue> queues = new(StringComparer.Ordinal);
    public static CommunityQueue of(string contact) => queues.GetOrAdd(contact, _ => new CommunityQueue());

    private readonly Queue<(Action job, bool keep)> waiting = new();
    private bool running;

    /** `keep`: the user asked for it, so it still runs when the node stops; an event of the service comes again. */
    public void post(Action job, bool keep = false)
    {
        lock (waiting)
        {
            waiting.Enqueue((job, keep));
            if (running)
            {
                return;
            }
            running = true;
        }
        Task.Run(run);
    }

    /** The stop of the node: the waiting events are left, and `job` runs after the one that runs now. */
    public Task last(Action job)
    {
        TaskCompletionSource done = new(TaskCreationOptions.RunContinuationsAsynchronously);
        lock (waiting)
        {
            (Action job, bool keep)[] all = waiting.ToArray();
            waiting.Clear();
            foreach ((Action job, bool keep) w in all)
            {
                if (w.keep)
                {
                    waiting.Enqueue(w);
                }
            }
        }
        post(() => { try { job(); } finally { done.SetResult(); } }, true);
        return done.Task;
    }

    private void run()
    {
        while (true)
        {
            Action job;
            lock (waiting)
            {
                if (waiting.Count == 0)
                {
                    running = false;
                    return;
                }
                job = waiting.Dequeue().job;
            }
            try
            {
                job();
            }
            catch (Exception e)
            {
                Logging.warn("Community: a job failed (" + e.GetType().Name + ")");
            }
        }
    }
}
