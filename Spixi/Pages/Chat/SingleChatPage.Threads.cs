using IXICore.Meta;
using IXICore.Streaming;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;

namespace SPIXI
{
    /* The threads of a 1:1 chat on its page (the lists: SThreads.cs, the rules: ThreadRules.cs). The page shows one thread, `selectedChannel`;
     * its title says which, and what waits in the others; a tap lists them all. A chat with only the main chat gets no push of this file. */
    public partial class SingleChatPage
    {
        private const int LineRows = 40;           // how many rows of one page of the list get the line of their last message (one file each)

        private string threadsPushed = ThreadsNone;   // the last setThreads of this document
        private const string ThreadsNone = "0";
        private bool firstLoadDone = false;
        private int freshThread = 0;               // the number of a new thread with no message yet; it is in no list

        internal bool shows(int channel) => ThreadRules.seenNow(true, SThreads.on(friend), selectedChannel, channel);

        /** setThreads(kind, number, name, waiting, own): kind "0" no threads · "1" the list · "2" the list with "New thread". On a change only. */
        private void pushThreads()
        {
            if (!SThreads.on(friend)) return;
            lock (seenGate)
            {
                int n = selectedChannel;
                (bool any, string name, int elsewhere, bool own) = SThreads.titleOf(friend, n);
                bool make = SAgentChat.knowsThreads(friend);
                string[] now = !any && !make ? new[] { ThreadsNone }
                    : new[] { make ? "2" : "1", n.ToString(), name, elsewhere.ToString(), own || (n != 0 && n == freshThread) ? "1" : "0" };
                if (AgentChatRules.changed(ref threadsPushed, string.Join("\n", now))) Utils.sendUiCommand(this, "setThreads", now);
            }
        }

        /** Another thread on this page. UI thread. The same steps as a switch of the channel in a bot room. */
        internal void openThread(int channel)
        {
            bool other = channel != selectedChannel;
            selectedChannel = channel;
            if (other) SThreads.opened(friend, channel);
            pushThreads();
            pushWork();
            if (!other) return;
            loadMessages();
            Utils.sendUiCommand(this, "onChatScreenLoaded");
            if (!seenGate.hold("notes", clearSeenNotes)) clearSeenNotes();
        }

        /** A thread that was asked for (a tap on a notification, "Show in chat") while this page is up. True = the page went there. UI thread. */
        internal bool openWanted()
        {
            if (SThreads.takeWanted(friend) is not int n || n == selectedChannel) return false;
            lock (seenGate)
                if (!firstLoadDone)   // the load that comes, or runs now, takes it
                {
                    selectedChannel = n;
                    SThreads.opened(friend, n);
                    return true;
                }
            openThread(n);
            return true;
        }

        /** The load of an open. A thread that was chosen while it ran wins. */
        private void loadShown()
        {
            bool again;
            do
            {
                int channel = selectedChannel;
                try { loadMessages(); }
                catch (Exception) { lock (seenGate) firstLoadDone = true; throw; }
                lock (seenGate) { again = SThreads.on(friend) && channel != selectedChannel && !isDisposed; firstLoadDone = !again; }
            } while (again);
        }

        /** Before new words of the user go out: a contact that did not say that it knows threads gets them in the main chat, and the page shows it. */
        private void toWords()
        {
            if (SThreads.on(friend)) openThread(ThreadRules.wordsTo(AgentThreadFlags.On, SAgentChat.knowsThreads(friend), selectedChannel));
        }

        /** A new row came. In a thread that is not on the page the title counts it, and one that the user made himself (a payment, an app
         *  invite) is said, too. */
        internal void rowElsewhere(FriendMessage message, int channel)
        {
            if (shows(channel)) return;
            pushThreads();
            if (message.localSender && !rendersNothing(message)) Utils.sendUiCommand(this, "threadRowElsewhere", channel.ToString());
        }

        /** All messages of this chat were deleted: what is left is the main chat. */
        internal void loadCleared()
        {
            if (SThreads.on(friend)) selectedChannel = 0;
            loadMessages();
            pushThreads();
        }

        private bool onThreadsVerb(string url)
        {
            if (ThreadRules.verb(url) is not (string word, int n)) return false;
            if (!SThreads.on(friend) || word.Length == 0 || (word == "open" && n != selectedChannel && !SThreads.exists(friend, n)))
            {
                Logging.warn("ixian:threads refused");
                return true;
            }
            if (word == "list") Task.Run(() => pushThreadRows(n));
            else if (word == "open") openThread(n);
            else if (!SAgentChat.knowsThreads(friend)) pushThreads();
            else if (freshThread == 0 || selectedChannel != freshThread || SThreads.exists(friend, freshThread)) openThread(freshThread = SThreads.fresh(friend));
            return true;
        }

        /** addThreads(json, from, more): the rows [{ n, name, unread, own, ts, kind, text }]. `text` is the contact's text, for a text node only. */
        private void pushThreadRows(int from)
        {
            try
            {
                (List<ThreadRow> rows, bool more) = SThreads.page(friend, from);
                using MemoryStream ms = new MemoryStream();
                using (Utf8JsonWriter w = new Utf8JsonWriter(ms))
                {
                    w.WriteStartArray();
                    for (int i = 0; i < rows.Count; i++)
                    {
                        ThreadRow r = rows[i];
                        FriendMessage? last = i < LineRows ? SThreads.snapshot(friend, r.n).FindLast(m => !rendersNothing(m)) : null;
                        w.WriteStartObject();
                        w.WriteNumber("n", r.n); w.WriteString("name", r.name); w.WriteNumber("unread", r.unread); w.WriteBoolean("own", r.mine);
                        w.WriteNumber("ts", last?.timestamp ?? r.at);
                        (string kind, string text) = lineOf(last);
                        w.WriteString("kind", kind); w.WriteString("text", text);
                        w.WriteEndObject();
                    }
                    w.WriteEndArray();
                }
                if (!isDisposed) Utils.sendUiCommand(this, "addThreads", Encoding.UTF8.GetString(ms.ToArray()), from.ToString(), more ? "1" : "0");
            }
            catch (Exception e) { Logging.warn("threads: the list was not pushed (" + e.GetType().Name + ")"); }
        }

        /** What the list says of a message: its kind in the page's own words (replyKindLabel), or its text on one line. */
        private static (string kind, string text) lineOf(FriendMessage? m)
        {
            switch (m?.type)
            {
                case FriendMessageType.standard:
                    return VoiceCodec.tryPeekInline(m.message, out _) ? ("voice", "") : ("", ThreadList.nameOf(ReplyQuote.stripForExcerpt(m.message)));
                case FriendMessageType.fileHeader:
                    return (SharedItems.parseFileHeader(m.message, out string name, out _) && SharedItems.isImageName(name) ? "image" : "file", "");
                case FriendMessageType.sentFunds: case FriendMessageType.requestFunds: return ("payment", "");
                case FriendMessageType.voiceCall: case FriendMessageType.voiceCallEnd: return ("call", "");
                case FriendMessageType.appSession: return ("app", "");
                default: return ("", "");
            }
        }
    }
}
