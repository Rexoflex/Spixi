/* NetPauseFlags.Pause (Android): the network pause in the background — the PURE half. WaitMs after the app leaves the
 * screen (or after the start of a node that a push started) both client managers are paused and the two presence-request
 * gates of CoreConfig are held shut; every WaitMs after that a socket that came back is paused again (the sweep). A call or
 * a running file transfer holds the pause off, and undoes it when it is on. At the return to the screen everything is put
 * back; a pause that was due but never ran (a frozen process) is run and undone at once (the thaw), so the old sockets go.
 * No MAUI, no Android, no Core type: the harness runs it (scripts/csh/NetPauseTests.cs); the effects are
 * Platforms/Android/NetPauseAndroid.cs. */
using System;

namespace SPIXI;

public enum NetPauseStep { None, Wait, Hold, Unpause, Pause, Sweep, Idle }

public static class NetPauseRules
{
    public const int WaitMs = 10_000;              // the time in the background before the pause, and between two sweeps
    public const long TransferQuietSeconds = 30;   // a transfer with no packet for this long no longer holds the pause off
    public const bool DefaultOn = false;

    /** The switch from the stored int (-1 = absent): a stored 1 or 0 acts only in dev mode; anything else = the default. */
    public static bool effective(bool devMode, int stored) => devMode && (stored == 0 || stored == 1) ? stored == 1 : DefaultOn;

    /** The newest packet (Clock seconds; 0 = none) is less than TransferQuietSeconds old. */
    public static bool transferRuns(long lastActivity, long now) => lastActivity > 0 && now - lastActivity < TransferQuietSeconds;

    public static NetPauseStep step(bool inBg, long bgMs, bool paused, bool hold, int connected) =>
        !inBg ? NetPauseStep.None : bgMs < WaitMs ? NetPauseStep.Wait : hold ? (paused ? NetPauseStep.Unpause : NetPauseStep.Hold)
        : !paused ? NetPauseStep.Pause : connected > 0 ? NetPauseStep.Sweep : NetPauseStep.Idle;

    /** At the return: the pause was due but never ran. */
    public static bool thaw(bool inBg, long bgMs, bool paused) => inBg && !paused && bgMs >= WaitMs;
}

/** nowMs: a monotonic clock that counts deep sleep and a frozen process · arm: (re)arms the ONE timer, ms < 0 = off ·
 *  connected: the sockets of both managers · gate / setGate: the forced (true) or the plain presence-request gate. */
public interface INetPauseEffects
{
    long nowMs(); void arm(int ms); bool callActive(); bool transferActive(); int connected();
    void pauseClients(); void pauseStream(); void resumeClients(); void resumeStream();
    int gate(bool forced); void setGate(bool forced, int value); void log(string line);
}

/** The state machine over the effects: ONE lock; no public method throws; every effect call has its own try. */
public sealed class NetPauseDriver(INetPauseEffects fx)
{
    private readonly object sync = new object();
    private bool inBg, paused, held;                         // held = both gates shut, their old values saved
    private long since; private string entry = "screen";     // nowMs at the background entry; why it began: screen | start
    private int savedForced, savedPlain;

    public bool Paused { get { lock (sync) return paused; } }
    public bool InBackground { get { lock (sync) return inBg; } }

    /** OnPause ("screen") or a node that a push started ("start"). A clock that throws = no background entry. */
    public void onBackground(string why) => guard(() =>
    {
        if (!inBg) { since = fx.nowMs(); inBg = true; entry = why == "start" ? "start" : "screen"; }
        arm(Math.Clamp(NetPauseRules.WaitMs - bgMs(), 0, NetPauseRules.WaitMs));
    });

    /** An activity is created: in front again (OnResume follows and undoes). */
    public void onActivityCreate() => guard(() => inBg = false);

    public void onTimer() => guard(() =>
    {
        long bg = inBg ? bgMs() : 0;
        string word = "call";
        bool hold = inBg && bg >= NetPauseRules.WaitMs && holds(out word);
        int conn = 0;
        if (paused && !hold) quiet(() => conn = fx.connected());
        NetPauseStep s = NetPauseRules.step(inBg, bg, paused, hold, conn);
        if (s == NetPauseStep.Hold) log("hold", word, bg);
        if (s == NetPauseStep.Unpause) { undo(); log("resume", word, bg); }
        if (s == NetPauseStep.Pause) { pause(); log("pause", entry, bg); }
        if (s == NetPauseStep.Sweep) { quiet(fx.pauseClients); quiet(fx.pauseStream); log("sweep", "socket", bg); }
        if (s != NetPauseStep.None) arm(s == NetPauseStep.Wait ? NetPauseRules.WaitMs - bg : NetPauseRules.WaitMs);
    });

    /** OnResume: first the thaw, then the undo of whatever was done; the timer off. */
    public void onResume() => guard(() =>
    {
        long bg = inBg ? bgMs() : -1;
        if (NetPauseRules.thaw(inBg, bg, paused)) { log("thaw", "late", bg); pause(); log("pause", "thaw", bg); }
        if (paused || held) { undo(); log("resume", "screen", bg); }
        inBg = false;
        arm(-1);
    });

    /** The gates are saved once (only when not held) and shut, then both managers paused. */
    private void pause()
    {
        paused = true;
        if (!held) quiet(() => { savedForced = fx.gate(true); savedPlain = fx.gate(false); held = true; });
        if (held) { quiet(() => fx.setGate(true, int.MaxValue)); quiet(() => fx.setGate(false, int.MaxValue)); }
        quiet(fx.pauseClients); quiet(fx.pauseStream);
    }

    private void undo()
    {
        quiet(fx.resumeClients); quiet(fx.resumeStream);
        if (held) { quiet(() => fx.setGate(true, savedForced)); quiet(() => fx.setGate(false, savedPlain)); }
        paused = held = false;
    }

    /** A call, else a running transfer; a read that throws holds too. */
    private bool holds(out string word) { word = "call"; if (asks(fx.callActive)) return true; word = "transfer"; return asks(fx.transferActive); }
    private static bool asks(Func<bool> read) { try { return read(); } catch (Exception) { return true; } }
    private void guard(Action body) { try { lock (sync) body(); } catch (Exception) { } }
    private static void quiet(Action effect) { try { effect(); } catch (Exception) { } }
    private long bgMs() { try { return fx.nowMs() - since; } catch (Exception) { return 0; } }   // a clock that throws = 0
    private void arm(long ms) => quiet(() => fx.arm(ms < 0 ? -1 : (int)Math.Min(ms, int.MaxValue)));

    /** Fixed words; bg = the whole seconds in the background, when known (ms >= 0). */
    private void log(string verb, string word, long ms)
    {
#if SPIXI_DEV_COEXIST
        quiet(() => fx.log("[BGPAUSE] " + verb + " why=" + word + (ms >= 0 ? " bg=" + ms / 1000 : "")));
#endif
    }
}
