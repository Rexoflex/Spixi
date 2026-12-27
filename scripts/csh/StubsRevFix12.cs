// revfix12 (P172): what the REAL Spixi/Pages/Chat/SingleChatPage.Seen.cs and Spixi/VoIP/VoiceClips.cs touch of MAUI, the platforms and the rest of the
// page. The model page stands for SingleChatPage.xaml.cs: its updateMessageReadStatus is that method without its pushes (the real text and the call
// sites are held by scripts/pins-revfix12/a-cs.mjs).
using System;
using System.Collections.Generic;
using IXICore.Streaming;

namespace Microsoft.Maui.Controls { public class Application { public static Application? Current; } }

namespace Spixi
{
    public class App : Microsoft.Maui.Controls.Application { public static bool isInForeground = true; public bool isAppLockActive; }

    public static class SPushService
    {
        public static List<string> cleared = new List<string>();
        public static void clearNotifications(int unread) => cleared.Add("all");
        public static void cancelNotification(int id) => cleared.Add("call");
    }

    public class SSpixiPermissions { public static bool hasAudioRecordingPermissions() => true; public static void requestAudioRecordingPermissions() { } }

    /** A recorder that gives one packet at its start and one at its stop; `stopping` runs inside the stop. */
    public class SAudioRecorder : SPIXI.VoIP.IAudioRecorder
    {
        public static Action? stopping;
        private Action<byte[]>? data; private bool on;
        private void packet() => data?.Invoke(new byte[] { 2, 0, 7, 7 });
        public void setOnSoundDataReceived(Action<byte[]> d) => data = d;
        public void setOnVoiceLevel(Action<int>? l) { }
        public void setMuted(bool m) { }
        public void start(string codec) { }
        public void startVoiceMessage(int bitrate, Action? interrupted) { on = true; packet(); }
        public bool isRunning() => on;
        public void stop() { on = false; packet(); Action? s = stopping; stopping = null; s?.Invoke(); }
        public void Dispose() { if (on) stop(); }
    }

    public class SAudioPlayer : SPIXI.VoIP.IAudioPlayer
    {
        public void start(string codec) { } public void startVoiceMessage(Action? interrupted) { } public void stop() { } public bool isRunning() => true;
        public int write(byte[] d) => d.Length; public void setVolume(float v) { } public void Dispose() { }
    }
}

namespace SPIXI.VoIP { public static class VoIPManager { public static bool isInitiated() => false; } }

namespace SPIXI.Meta { public static class SNotificationPrefs { public static bool muted; public static bool isChatMuted(Friend f) => muted; public static int notificationIdFor(IXICore.Address a, bool call) => 1; } }

namespace SPIXI
{
    public static class UIHelpers { public static List<string> pushed = new List<string>(); public static void setContactStatus(IXICore.Address a, bool on, int unread, string ex, long ts) => pushed.Add("count " + unread); }

    public class PageBase
    {
        protected volatile bool isDisposed;
        protected virtual void onTornDown() { }
        public void Dispose() { isDisposed = true; onTornDown(); }
    }

    public partial class SingleChatPage : PageBase
    {
        public Friend friend; public List<string> receipts = new List<string>(), told = new List<string>();
        public SingleChatPage(Friend f) { friend = f; }
        private void pushZeroedChatRow() => told.Add("row");
        private void clearReactionFlag() => told.Add("heart");
        private void dropMediaBatch() => told.Add("photos");
        private void mediaRevoke() => told.Add("grants");
        private static void onMain(Action a) => a();
        private void updateMessageReadStatus(FriendMessage m, int channel, bool wasSeen = false)
        {
            if (readWaits(m, channel)) return;
            bool front = wasSeen || Spixi.App.isInForeground;
            if (front && friend.metaData.unreadMessageCount > 0) friend.metaData.unreadMessageCount = 0;
            if (m.read || m.localSender || !front || m.type == FriendMessageType.requestAdd) return;
            m.read = true;
            lock (receipts) receipts.Add(channel + ":" + IXICore.Crypto.hashToString(m.id));
        }

        /** loadMessages, then the end of onLoad. */
        public void load(int channel = 0)
        {
            bool later = enterWaits();
            if (!later) { friend.metaData.unreadMessageCount = 0; clearReactionFlag(); }
            foreach (FriendMessage m in friend.rows[channel].ToArray()) updateMessageReadStatus(m, channel);
            if (!seenGate.hold("notes", clearSeenNotes)) clearSeenNotes();
        }
        public void arrives(FriendMessage m, int channel = 0) { friend.rows[channel].Add(m); countUnseenArrival(m); updateMessageReadStatus(m, channel); }
        public void presented() => cameOnScreen();
        public void tick() => seenCheck();
        public int ownDot => ownUnreadWaiting();
        public bool seen => seenGate.isSeen;
    }
}
