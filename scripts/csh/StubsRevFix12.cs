// revfix12 (P172): what the REAL Spixi/Pages/Chat/SingleChatPage.Seen.cs and Spixi/VoIP/VoiceClips.cs touch of MAUI, the platforms and the rest of the
// page. The model page stands for SingleChatPage.xaml.cs: its updateMessageReadStatus is that method without its pushes (the real text and the call
// sites are held by scripts/pins-revfix12/a-cs.mjs).
using System;
using System.Collections.Generic;
using IXICore.Streaming;

namespace Microsoft.Maui.Controls { public class Application { public static Application? Current; } public class Page { } }

namespace Spixi
{
    public class App : Microsoft.Maui.Controls.Application { public static bool isInForeground = true, returning; public bool isAppLockActive; }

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

namespace SPIXI
{
    public static partial class UIHelpers { public static List<string> pushed = new List<string>(); public static void setContactStatus(IXICore.Address a, bool on, int unread, string ex, long ts) => pushed.Add("count " + unread); }

    /** Whether the contact is shown as an agent chat, says that it is an agent, and said that it knows threads: the test says it. */
    public static class SAgentChat { public static bool knows, chat, agent; public static bool knowsThreads(Friend f) => AgentThreadFlags.On && knows; public static bool shown(Friend f) => chat && f.type == FriendType.Normal && !f.bot && f.approved; public static bool claims(Friend f) => agent; }
    public static class CoreMessageWriter { public static int asked; public static bool clearDeletedLast(Friend f, byte[] id) { asked++; return false; } }
    public static partial class SharedItems
    {
        public static bool parseFileHeader(string m, out string name, out ulong size) { string[] p = m.Split(':'); name = p.Length > 1 ? p[1] : ""; size = 0; return p.Length > 1; }
        public static bool isImageName(string n) => n.EndsWith(".jpg");
    }

    /** SpixiContentPage.cs for the REAL SpixiContentPage.Life.cs: the stack of the open overlays, and closeOverlay without its views. */
    public partial class SpixiContentPage : Microsoft.Maui.Controls.Page
    {
        private sealed class PreloadOp { public SpixiContentPage target = null!; public bool closing; public int column = -1; }
        private static readonly object preloadLock = new object();
        private static readonly List<PreloadOp> overlayStack = new List<PreloadOp>();
        private static SpixiContentPage? overlayHost = null;
        protected volatile bool isDisposed;
        public void Dispose() { isDisposed = true; onTornDown(); }
        /** Nothing is open, and no page left a moment ago. */
        public static void none() { overlayStack.Clear(); Utils.pushed = null; pinnedWide = true; lastLeft = 0; }
        public static SpixiContentPage shows(SpixiContentPage page, int column = -1) { overlayStack.Add(new PreloadOp { target = page, column = column }); return page; }
        /** closeOverlay; `later` = the page over it left more than a blink ago. */
        public static void close(SpixiContentPage page, bool later = false)
        {
            if (later) lastLeft -= 1000;
            PreloadOp op = overlayStack.FindLast(o => o.target == page)!;
            lock (preloadLock) if (!leaveStack(op) || leaveStack(op)) throw new InvalidOperationException("one close, one time");
            page.Dispose();
        }
    }

    public partial class SingleChatPage : SpixiContentPage
    {
        public Friend friend; public List<string> receipts = new List<string>(), told = new List<string>();
        public SingleChatPage(Friend f) { friend = f; }
        private void pushZeroedChatRow() => told.Add("row");
        private void clearReactionFlag() => told.Add("heart");
        private void dropMediaBatch() => told.Add("photos");
        private void mediaRevoke() => told.Add("grants");
        private static void onMain(Action a) => a();
        /* SingleChatPage.xaml.cs for SingleChatPage.Threads.cs (tests: ThreadTests.cs) */
        internal int selectedChannel; internal bool pageLoaded = true; public List<string> pushes = new List<string>();
        internal Action? duringLoad;
        internal void loadMessages() { load(selectedChannel); pushes.Add("messages of " + selectedChannel); Action? d = duringLoad; duringLoad = null; d?.Invoke(); }
        private static bool rendersNothing(FriendMessage m) => m.message == "";
        internal void open() { selectedChannel = SPIXI.Meta.SThreads.openOn(friend); pushThreads(); loadShown(); }
        internal bool verb(string url) => onThreadsVerb(url) || onWorkVerb(url);
        internal void words() => toWords();
        internal void tickThreads() => pushThreads();
        internal void tickWork() => pushWork();

        private void updateMessageReadStatus(FriendMessage m, int channel, bool wasSeen = false)
        {
            if (!wasSeen && readWaits(m, channel)) return;
            bool front = wasSeen || Spixi.App.isInForeground;
            if (front && SPIXI.Meta.SThreads.unreadOf(friend, channel) > 0) SPIXI.Meta.SThreads.seen(friend, channel);
            if (m.localSender || !front || m.type == FriendMessageType.requestAdd || !claimRead(m)) return;
            lock (receipts) receipts.Add(channel + ":" + IXICore.Crypto.hashToString(m.id));
        }

        /** loadMessages, then the end of onLoad. */
        public void load(int channel = 0)
        {
            bool later = enterWaits();
            if (!later) { SPIXI.Meta.SThreads.seen(friend, channel); clearReactionFlag(); }
            foreach (FriendMessage m in friend.getMessages(channel)!.ToArray()) updateMessageReadStatus(m, channel);
            notesWhenSeen();
        }
        /** Node.addMessageWithType: its question before the count, then the insert into the open page. Answers whether a notice is posted. */
        public bool comes(FriendMessage m, int channel = 0)
        {
            SPIXI.Meta.SThreads.arrived(friend, channel, m);
            if (!seesNow(channel) && friend.addedTimestamp <= m.timestamp && UnreadRule.countsAsUnread(m.type, m.localSender, false)) SPIXI.Meta.SThreads.count(friend, channel);
            bool notice = Spixi.App.isInForeground == false || !seesNow(channel);
            arrives(m, channel);
            return notice;
        }
        public void arrives(FriendMessage m, int channel = 0) { friend.rows[channel].Add(m); countUnseenArrival(m, channel); if (shows(channel)) updateMessageReadStatus(m, channel); }
        public void presented() => cameOnScreen();
        public void tick() => seenCheck();
        public int ownDot => ownUnreadWaiting();
        public bool seen => seenGate.isSeen;
    }
}
