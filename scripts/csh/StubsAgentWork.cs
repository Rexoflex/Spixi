// "Working" and Stop: what the REAL SAgentWork.cs and SingleChatPage.Work.cs touch of Core and of the rest of the app. What goes out is recorded.
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;

namespace IXICore.Streaming
{
    public enum SpixiMessageCode { chat, fileHeader, chatStream }
    /** The form is this harness's own: the code, the thread, the data. Core's form runs in scripts/pins-ag4/work-run.mjs. */
    public class SpixiMessage
    {
        public SpixiMessageCode type; public byte[] data; public int channel;
        public SpixiMessage(SpixiMessageCode t, byte[] d, int c = 0) { type = t; data = d; channel = c; }
        public SpixiMessage(byte[] b) { type = (SpixiMessageCode)b[0]; channel = BitConverter.ToInt32(b, 1); data = b[5..]; }
        public byte[] getBytes() => new[] { (byte)type }.Concat(BitConverter.GetBytes(channel)).Concat(data).ToArray();
    }

    public static class CoreStreamProcessor
    {
        /** "chat 1 the words" for a message, "agent {json}" for a word to the agent. */
        public static List<string> sent = new List<string>();
        public static Action? sending;
        public static void sendSpixiMessage(Friend f, SpixiMessage m, object? encryption, byte[] id) { sending?.Invoke(); lock (sent) sent.Add(m.type + " " + m.channel + " " + Encoding.UTF8.GetString(m.data)); }
        public static void sendAppProtocolData(Friend f, byte[] protocol, byte[] data) { lock (sent) sent.Add("agent " + Encoding.UTF8.GetString(data)); }
    }
}

namespace SPIXI
{
    public static partial class Utils { public static SingleChatPage? page; public static SingleChatPage? getChatPage(IXICore.Streaming.Friend f) => page != null && page.friend == f ? page : null;
        /** The page that lies over the home page. */
        public static Microsoft.Maui.Controls.Page? pushed; public static Microsoft.Maui.Controls.Page[] navigationStackSnapshot() => pushed == null ? new Microsoft.Maui.Controls.Page[0] : new[] { pushed };
        public static void sendUiCommand(SingleChatPage page, string command, params string[] args) { lock (page.pushes) page.pushes.Add(command + "(" + string.Join("|", args) + ")"); } }

    /** The home page: a row that is pushed asks for its excerpt. */
    public static partial class UIHelpers { public static List<string> rows = new List<string>(); public static void refreshChatRowLive(IXICore.Streaming.Friend f) { string? r = SAgentWork.rowOf(f); lock (rows) rows.Add(r == null ? "excerpt" : "working:" + r); } }
}
