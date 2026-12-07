/* NetPauseFlags.Pause (Android): the effects of the network pause — the clock, the ONE timer, the call and transfer reads,
 * the socket count, the pause / resume of both client managers and the two presence-request gates. The rules and the
 * state machine: Utils/NetPauseRules.cs. MauiProgram's Android lifecycle handlers call Driver, each behind the switch. */
using IXICore;
using IXICore.Meta;
using IXICore.Network;
using System;
using System.Threading;

namespace SPIXI;

internal sealed class NetPauseAndroid : INetPauseEffects
{
    internal static readonly NetPauseDriver Driver = new NetPauseDriver(new NetPauseAndroid());
    private Timer? timer;   // made at the first arm; the driver calls arm under its lock

    public long nowMs() => global::Android.OS.SystemClock.ElapsedRealtime();   // counts deep sleep and a frozen process
    public void arm(int ms) { if (ms >= 0 || timer != null) (timer ??= new Timer(_ => Driver.onTimer())).Change(ms < 0 ? Timeout.Infinite : ms, Timeout.Infinite); }
    public bool callActive() => VoIP.VoIPManager.currentCallInitiated != 0 || VoIP.VoIPManager.currentCallStartedTime > 0;
    public bool transferActive() => NetPauseRules.transferRuns(TransferManager.lastTransferActivity(), Clock.getTimestamp());
    public int connected() => count(() => NetworkClientManager.getConnectedClients().Length) + count(() => StreamClientManager.getConnectedClients().Length);
    private static int count(Func<int> read) { try { return read(); } catch (Exception) { return 0; } }
    public void pauseClients() => NetworkClientManager.pause(); public void pauseStream() => StreamClientManager.pause();
    public void resumeClients() => NetworkClientManager.resume(); public void resumeStream() => StreamClientManager.resume();
    /** Spixi stays on screen at this pause (split screen, picture in picture: MainActivity.OnPause's rule); a throw = false. */
    internal static bool visible(global::Android.App.Activity a) { try { return global::Android.OS.Build.VERSION.SdkInt >= global::Android.OS.BuildVersionCodes.N && (a.IsInMultiWindowMode || a.IsInPictureInPictureMode); } catch (Exception) { return false; } }
    public int gate(bool forced) => forced ? CoreConfig.requestPresenceForcedTimeout : CoreConfig.requestPresenceTimeout;
    public void setGate(bool forced, int value) { if (forced) CoreConfig.requestPresenceForcedTimeout = value; else CoreConfig.requestPresenceTimeout = value; }

#if SPIXI_DEV_COEXIST
    public void log(string line) => Logging.info(line);
#else
    public void log(string line) { }
#endif
}
