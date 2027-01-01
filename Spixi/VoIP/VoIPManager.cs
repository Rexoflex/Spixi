using IXICore;
using IXICore.Meta;
using IXICore.Streaming;
using Microsoft.Maui.Controls;
using Spixi;
using SPIXI.Interfaces;
using SPIXI.Lang;
using SPIXI.Meta;
using System;
using System.Linq;
using System.Text;
using System.Threading;

namespace SPIXI.VoIP
{

    public class VoIPManager
    {
        public static byte[]? currentCallSessionId { get; private set; }
        public static Friend currentCallContact { get; private set; }
        public static bool currentCallAccepted { get; private set; }
        public static bool currentCallCalleeAccepted { get; private set; }
        public static string? currentCallCodec { get; private set; }
        public static long currentCallStartedTime { get; private set; }

        static IAudioPlayer? audioPlayer = null;
        static IAudioRecorder? audioRecorder = null;

        /* The three LOCAL call controls. The call page SHOWS this state: CallPage.pushState sends it back
         * (setCallAudio), so a button always shows what C# did and never its own guess. They, and the ring
         * generation below, are reset at the start of a call AND in endVoIPSession (resetCallControls): a new
         * call never takes over a mute, a loudspeaker or a silenced ring. */
        public static bool currentCallMuted { get; private set; }
        public static bool currentCallSpeaker { get; private set; }
        public static bool currentCallRingSilenced { get; private set; }
        /* Goes up when an Accept is REFUSED (no microphone permission) and the ring must come back. The page
         * latches a ring that the user answered; a higher generation is the one signal that lifts the latch,
         * so an old echo never builds an answered ring again, and a refused Accept always does. */
        public static int currentCallRingGen { get; private set; }
        /* the control setters (UI thread), startVoIPSession's recorder hand-over and the
         * reset at call start/end (network, UI or ring-timeout thread) all take this lock */
        private static readonly object controlLock = new object();
        /* set inside controlLock when a call ends, cleared when the next one starts: a setSpeaker that
         * reaches the lock just after the teardown cannot raise the flag again (the session id is cleared
         * only after the lock is released) */
        private static bool controlsClosed = false;

        /* The largest decline-with-message text C# accepts. Presets are one short line; a
         * custom reply is a normal chat message, so the composer's own limit is the ceiling. */
        public const int DECLINE_MESSAGE_MAX = 500;

        static long lastPacketReceivedTime = 0;
        static Thread? lastPacketReceivedCheckThread = null;
        private static readonly object lastPacketReceivedLock = new object();

        static bool currentCallInitiator = false;
        static bool currentCallDeclinedLocally = false;   // THIS device rejected the call (the user declined, or no codec matched): its notification is cancelled, never "Missed call"

        /* The mark of a call that the user DECLINED on this device. It is the body of the ended-call message, so
         * that the chat bubble and the chats row say "declined" after a restart too: both read the stored message,
         * and an ended incoming call with an empty body reads as a missed call.
         * Why "-1" and not a word: the body of an ended call is its duration, and a build that does not know the
         * mark reads it with a bare Int32.Parse. "-1" parses, fails the test `seconds > 0` and shows "(0:00)"; a
         * word would throw in the render of the message. A real duration is not negative. */
        public const string declinedLocallyMarker = "-1";

        /// <summary>True when THIS device declined the call this message records.</summary>
        public static bool isDeclinedLocally(FriendMessage? msg)
        {
            return msg != null
                && msg.type == FriendMessageType.voiceCallEnd
                && msg.message == declinedLocallyMarker;
        }
        /* The same for the caller: the PEER declined (onRejectedCall). With an empty body the caller's card would
         * read "No answer". "-2" is safe for a build that does not know the mark, for the reason given at "-1". */
        public const string declinedRemotelyMarker = "-2";

        /// <summary>True when the PEER declined the call this message records (the caller's side).</summary>
        public static bool isDeclinedRemotely(FriendMessage? msg)
        {
            return msg != null
                && msg.type == FriendMessageType.voiceCallEnd
                && msg.message == declinedRemotelyMarker;
        }

        private static bool currentCallDeclinedRemotely = false;   // set by onRejectedCall; reset with the other call fields

        public static long currentCallInitiated { get; private set; } = 0;

        public static bool isInitiated()
        {
            if(currentCallSessionId != null)
            {
                return true;
            }
            return false;
        }

        public static void initiateCall(Friend friend)
        {
            if (currentCallSessionId != null)
            {
                return;
            }

            SSpixiPermissions.requestAudioRecordingPermissions();

            lock (controlLock) { resetCallControls(false); }   // a new call never takes over a control
            currentCallSessionId = Guid.NewGuid().ToByteArray();
            /* After the session id is set: from now on VoiceClips refuses a voice record or a play (it tests
             * isInitiated()), and what already runs is stopped here. A recording is kept. */
            VoiceClips.interruptAll("call");
            currentCallContact = friend;
            currentCallCalleeAccepted = false;
            currentCallAccepted = true;
            currentCallCodec = null;
            currentCallInitiator = true;
            currentCallInitiated = Clock.getTimestamp();

            string codecs = String.Join("|", SSpixiCodecInfo.getSupportedAudioCodecs());

            var sm = StreamProcessor.sendAppRequest(friend, "spixi.voip", currentCallSessionId, Encoding.UTF8.GetBytes(codecs), "spixi.voip");
            Node.addMessageWithType(currentCallSessionId, FriendMessageType.voiceCall, friend.walletAddress, 0, "", true, null, 0, false);
            // Shows the dialing state on the one call surface (CallPage). The method kept its name of before:
            // it sends nothing to the other pages.
            SpixiContentPage.broadcastCallBar(currentCallSessionId, SpixiLocalization._SL("global-call-dialing") + " " + friend.nickname + "...", 0);
            
            aquirePowerLocks();
            // Each audio trigger logs its name at info level: the platform helpers log exceptions only.
            Logging.info("SND call-tone: dialing");
            SPlatformUtils.startDialtone(DialtoneType.dialing);
            startRingTimeout();   // an unanswered call must not ring forever
        }

        /// <param name="agedSeconds">How much of the caller's ring budget this request already spent in
        /// transit. 0 for every live call.</param>
        public static bool onReceivedCall(Friend friend, byte[] session_id, byte[] data, long agedSeconds = 0)
        {
            if (currentCallSessionId != null)
            {
                if (!currentCallSessionId.SequenceEqual(session_id))
                {
                    StreamProcessor.sendAppRequestReject(friend, session_id);
                }
                return false;
            }

            lock (controlLock) { resetCallControls(false); }   // a new call never takes over a control
            currentCallSessionId = session_id;
            currentCallContact = friend;
            currentCallCalleeAccepted = true;
            currentCallAccepted = false;
            currentCallCodec = null;
            currentCallInitiator = false;
            // Backdate the ring budget by the time that the request already spent in transit.
            currentCallInitiated = Clock.getTimestamp() - (agedSeconds > 0 ? agedSeconds : 0);

            string codecs_str = Encoding.UTF8.GetString(data);

            string[] codecs = codecs_str.Split(new string[] { "|" }, StringSplitOptions.RemoveEmptyEntries);
            foreach (var codec in codecs)
            {
                if (SSpixiCodecInfo.isCodecSupported(codec))
                {
                    currentCallCodec = codec;
                    break;
                }
            }
            if (currentCallCodec == null)
            {
                Logging.error("Unsupported audio codecs: " + codecs_str);
                rejectCall(session_id);
                return false;
            }
            VoiceClips.interruptAll("call");   // after the session id is set (see initiateCall): a recording is kept, a clip stops
            aquirePowerLocks();
            // Ask for the microphone at RING time, so that the system dialog is answered while the phone
            // rings and not inside the answer tap (see acceptCall). This runs on the stream thread, and
            // Android must start a permission request from the main thread.
            if (!SSpixiPermissions.hasAudioRecordingPermissions())
            {
                Microsoft.Maui.ApplicationModel.MainThread.BeginInvokeOnMainThread(() =>
                {
                    SSpixiPermissions.requestAudioRecordingPermissions();
                });
            }
            /* Only the ring SOUND is gated here; the session is made in each case. No ring for a muted
             * contact, and none while the app lock is up: the lock shows no call UI, so the user could not
             * stop the ring. The notification still comes and can be answered. The call must stay
             * answerable from the notification, and the ring timeout must still run, so that an unanswered
             * call becomes a missed call. */
            bool ringAllowed = true;
            try
            {
                if (!SPIXI.Meta.SNotificationPrefs.shouldRingForCall(friend))
                {
                    ringAllowed = false;
                    Logging.info("SND call-tone: SUPPRESSED, the contact is muted");
                }
                else if (Microsoft.Maui.Controls.Application.Current is App app && app.isAppLockActive)
                {
                    ringAllowed = false;
                    Logging.info("SND call-tone: SUPPRESSED, the app lock is up and no call UI can be shown (#272)");
                }
            }
            catch (Exception rex)
            {
                // A gate that throws must not silence a real call.
                Logging.warn("SND call-tone: the ring gate threw, ringing anyway: " + rex.Message);
                ringAllowed = true;
            }
            if (ringAllowed && !SNotificationPrefs.callRingtone)
            {
                ringAllowed = false;   // Account → Notifications → "Call ringtone" is off; the call UI still shows
                Logging.info("SND call-tone: SUPPRESSED, the call ringtone is off (E-W4)");
            }
            if (ringAllowed)
            {
                Logging.info("SND call-tone: ringing");
                SPlatformUtils.startRinging();
            }
            startRingTimeout();   // #265: the incoming overlay auto-clears on the SAME budget
            return true;
        }

        private static void aquirePowerLocks()
        {
            SPowerManager.AquireLock("screenDim");
            SPowerManager.AquireLock("partial");
            SPowerManager.AquireLock("wifi");
            SPowerManager.AquireLock("proximityScreenOff");
        }

        private static void releasePowerLocks()
        {
            SPowerManager.ReleaseLock("screenDim");
            SPowerManager.ReleaseLock("partial");
            SPowerManager.ReleaseLock("wifi");
            SPowerManager.ReleaseLock("proximityScreenOff");
        }

        private static void startVoIPSession()
        {
            if (currentCallCodec == null)
            {
                Logging.error("No current call codec!");
                return;
            }

            SPlatformUtils.stopDialtone();
            SPlatformUtils.stopRinging();
            try
            {
                audioPlayer = SAudioPlayer.Instance();
                audioPlayer.start(currentCallCodec);

                // A mute that was tapped while dialing is applied here (the recorder did not exist before),
                // BEFORE start, so that no frame goes out unmuted, and under controlLock, so that a mute tapped
                // at the same moment is not lost. A hang-up that raced this Accept has closed the controls:
                // never start a recorder for a call that has ended (the microphone would stay live).
                IAudioRecorder recorder = SAudioRecorder.Instance();
                bool closedMeanwhile;
                lock (controlLock)
                {
                    closedMeanwhile = controlsClosed;
                    if (!closedMeanwhile)
                    {
                        audioRecorder = recorder;
                        recorder.setMuted(currentCallMuted);
                    }
                }
                if (closedMeanwhile)
                {
                    Logging.info("Call: ended before the audio session started — recorder not started");
                    return;
                }
                recorder.start(currentCallCodec);
                // The recorder and the player each set the platform audio session at their start (on iOS that
                // resets a route override), so the route is set AFTER them. The flag follows the answer of the
                // platform: a refused route must not stay "on" in the UI.
                lock (controlLock)
                {
                    if (currentCallSpeaker)
                    {
                        currentCallSpeaker = SPlatformUtils.setSpeakerphone(true);
                        if (!currentCallSpeaker)
                        {
                            Logging.info("Call: speaker refused at session start");
                            broadcastControlsAsync();
                        }
                    }
                }
                recorder.setOnSoundDataReceived((data) =>
                {
                    StreamProcessor.sendAppData(currentCallContact, currentCallSessionId, data);
                });
                currentCallStartedTime = Clock.getTimestamp();
                startLastPacketReceivedCheck();
            }
            catch(Exception e)
            {
                Logging.error("Exception occured while starting VoIP session: " + e);
                hangupCall(currentCallSessionId, true);
            }
        }

        private static void endVoIPSession()
        {
            SPlatformUtils.stopRinging();

            try
            {
                if (audioPlayer != null)
                {
                    audioPlayer.Dispose();
                    audioPlayer = null;
                }
            }
            catch (Exception e)
            {
                audioPlayer = null;
                Logging.error("Exception occured in endVoIPSession 1: " + e);
            }

            // Take the recorder AND close the controls in one step: a startVoIPSession that races this
            // teardown either hands its recorder over before (it is disposed here) or sees controlsClosed
            // and never starts it.
            IAudioRecorder? endingRecorder;
            lock (controlLock)
            {
                endingRecorder = audioRecorder;
                audioRecorder = null;
                controlsClosed = true;
            }
            try
            {
                endingRecorder?.Dispose();
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in endVoIPSession 2: " + e);
            }

            /* The call card can throw (Core endCall, the stores); a throw must not skip the missed-call notification
             * or the resets of the call fields below. */
            try
            {
                if (currentCallContact != null)
                {
                    bool callAccepted = currentCallAccepted && currentCallCalleeAccepted;
                    long callDuration = currentCallStartedTime > 0 ? Clock.getTimestamp() - currentCallStartedTime : 0;
                    var fm = currentCallContact.endCall(currentCallSessionId, currentCallAccepted && currentCallCalleeAccepted, callDuration, currentCallInitiator);
                    if (fm == null)
                    {
                        Logging.warn("Cannot end call, no message with session ID exists.");
                    } else
                    {
                        /* One branch for an answered and for an unanswered call: the call's own message is
                         * changed in place. A second message with the same id is no way: Ixian-Core refuses
                         * it as a duplicate and writes nothing. */
                        {
                            fm.type = FriendMessageType.voiceCallEnd;
                            if (callAccepted)
                            {
                                fm.message = callDuration.ToString();
                            }
                            else if (currentCallDeclinedLocally)
                            {
                                // The one writer of the decline mark. The latch is true only when this device
                                // rejected the call, so a call that rang out keeps its empty body and stays a
                                // "Missed call".
                                fm.message = declinedLocallyMarker;
                            }
                            else if (currentCallDeclinedRemotely)
                            {
                                // The peer declined: the caller's card says "Call declined", not "No answer".
                                fm.message = declinedRemotelyMarker;
                            }
                            /* The chats row reads a COPY: metaData.setLastMessage stores a new FriendMessage made
                             * from the bytes, so a change of `fm` reaches the message list and not the row. Without
                             * this refresh the bubble and the row disagree, and the old copy is the one that is
                             * stored. The refresh also carries the duration and the voiceCallEnd type of an
                             * answered call. */
                            var callMeta = currentCallContact.metaData;
                            if (callMeta.lastMessage != null && fm.id != null
                                && callMeta.lastMessage.id != null && callMeta.lastMessage.id.SequenceEqual(fm.id))
                            {
                                callMeta.setLastMessage(fm, 0);
                                currentCallContact.saveMetaData();
                            }
                            /* A MISSED INCOMING call raises the unread count HERE, at its end: its voiceCall row does not
                             * count at insert (UnreadRule.countsAsUnread), so a call that I placed, answered or declined on
                             * this device never counts. The rule: UnreadRule.missedCallCounts. */
                            if (UnreadRule.missedCallCounts(currentCallInitiator, callAccepted, currentCallDeclinedLocally, UIHelpers.isMessageSeenNow(currentCallContact, 0)))
                            {
                                SThreads.count(currentCallContact, 0);
                                currentCallContact.saveMetaData();
                                UIHelpers.shouldRefreshContacts = true;
                            }
                            IxianHandler.localStorage.requestWriteMessages(currentCallContact.walletAddress, 0);
                            UIHelpers.insertMessage(currentCallContact, 0, fm); if (UnreadRule.missedCallCounts(currentCallInitiator, callAccepted, currentCallDeclinedLocally, false)) SThreads.noticed(currentCallContact, 0);
                        }
                    }
                }
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in endVoIPSession (call card): " + e.GetType().Name);
            }

            /* The call notification at the end of a call. It comes AFTER the call card above has counted the missed
             * call, so that its badge number is right. The "Incoming call" row is posted while the call rings and
             * would outlive it. A missed call is posted again under the SAME id with the missed-call text: it
             * replaces the row (silent: the ring already happened). It is not cancelled, because the tray must keep
             * a missed call. An answered call is cancelled in acceptCall. */
            try
            {
                var endedWith = currentCallContact;
                if (endedWith != null && endedWith.walletAddress != null)
                {
                    int callNotifId = SPIXI.Meta.SNotificationPrefs.notificationIdFor(endedWith.walletAddress, true);
                    /* ANSWERED means that BOTH ends accepted. onReceivedCall sets currentCallCalleeAccepted at
                     * RING time for every incoming call, so that flag alone says nothing. */
                    bool answeredCall = currentCallAccepted && currentCallCalleeAccepted;
                    /* Declined here: the user SAW the call and dismissed it, so "Missed call" would be false. */
                    if (answeredCall || currentCallInitiator || currentCallDeclinedLocally)
                    {
                        // Answered, placed by us, or declined here: nothing was missed, so take the row down.
                        SPushService.cancelNotification(callNotifId);
                    }
                    else if (!SNotificationPrefs.shouldNotify(endedWith))
                    {
                        /* A muted contact gets no missed-call row. Only the banner is gated: the session, the
                         * ring timeout and the call in the chat history are as for every call. shouldNotify and
                         * not shouldRingForCall: this is a banner, so the master switch of the notifications
                         * holds for it too. showLocalNotification itself applies no policy. */
                        SPushService.cancelNotification(callNotifId);
                    }
                    else
                    {
                        // A truly MISSED incoming call: correct the row, do not delete it.
                        SPushService.showLocalNotification(
                            callNotifId,
                            "Spixi",
                            SpixiLocalization._SL("notification-missed-call") ?? "Missed call",
                            endedWith.walletAddress.ToString(),
                            false,      // alert: silent — the ring already happened
                            SChatPrefs.unreadTotalForBadge(),   // muted chats are not counted
                            "call");
                    }
                }
            }
            catch (Exception e)
            {
                Logging.warn("endVoIPSession: could not update the call notification: " + e.Message);
            }

            // The local controls never outlive their call. Where the platform can route, the route is reset
            // in every case (a setSpeaker that raced this teardown could leave the loudspeaker on for the
            // next call), under the lock that the setters take.
            lock (controlLock)
            {
                if (SPlatformUtils.callSpeakerRoute)
                {
                    try { SPlatformUtils.setSpeakerphone(false); }
                    catch (Exception e) { Logging.warn("endVoIPSession: speaker route not reset: " + e.GetType().Name); }
                }
                resetCallControls(true);
            }

            currentCallSessionId = null;
            currentCallContact = null;
            currentCallCalleeAccepted = false;
            currentCallAccepted = false;
            currentCallInitiator = false;   // every call field is reset here: a latched initiator would be wrong for the NEXT call
            currentCallDeclinedLocally = false;   // the same: a latched decline would take the missed row of the NEXT call away
            currentCallDeclinedRemotely = false;   // the same
            currentCallCodec = null;
            currentCallStartedTime = 0;
            currentCallInitiated = 0;
            lock (lastPacketReceivedLock)
            {
                lastPacketReceivedTime = 0;
                if (lastPacketReceivedCheckThread != null)
                {
                    try
                    {
                        lastPacketReceivedCheckThread.Interrupt();
                    }
                    catch (Exception)
                    {
                    }
                    lastPacketReceivedCheckThread = null;
                }
            }
            try
            {
                releasePowerLocks();
            }
            catch (Exception e)
            {
                Logging.error("Exception occured in endVoIPSession 3: " + e);
            }
            SpixiContentPage.broadcastHideCallBar();   // the call surface (CallPage) is dismissed
        }

        public static void acceptCall(byte[] session_id)
        {
            /* Clear the "Incoming call" notification at the ANSWER too: the user answers in the app and never
             * taps the notification, so it would stand for the whole call. */
            try
            {
                var acceptedWith = currentCallContact;
                if (acceptedWith != null && acceptedWith.walletAddress != null)
                {
                    SPushService.cancelNotification(
                        SPIXI.Meta.SNotificationPrefs.notificationIdFor(acceptedWith.walletAddress, true));
                }
            }
            catch (Exception e)
            {
                Logging.warn("acceptCall: could not clear the call notification: " + e.Message);
            }
            if (!hasSession(session_id))
            {
                return;
            }

            if (currentCallAccepted)
            {
                return;
            }

            // The permission request is ASYNC. Without the microphone permission the recorder throws, the
            // session hangs up, and the peer sees an accept and then a hang-up. So the accept is GATED: no
            // permission → make the request and do NOT accept. The call keeps ringing, and a second Accept
            // comes after the grant (the request at ring time in onReceivedCall makes this rare).
            if (!SSpixiPermissions.hasAudioRecordingPermissions())
            {
                Microsoft.Maui.ApplicationModel.MainThread.BeginInvokeOnMainThread(() =>
                {
                    SSpixiPermissions.requestAudioRecordingPermissions();
                });
                // The ring overlay of the page closes itself at the Accept tap. Set the refresh of the app
                // requests, so that the next UI tick (about 2 s, Node.updateUILoop) shows the ring again
                // on every path, with a system dialog or with none (a microphone that is denied for
                // good). Such a user cannot accept, but can always decline.
                lock (controlLock) { currentCallRingGen++; }   // lifts the page's latch of an answered ring
                UIHelpers.refreshAppRequests = true;
                return;
            }

            currentCallAccepted = true;
            StreamProcessor.sendAppRequestAccept(currentCallContact, session_id, Encoding.UTF8.GetBytes(currentCallCodec));
            startVoIPSession();
            if (currentCallContact != null)
            {
                // The one call surface (CallPage) changes from the ring to the in-call view, so no old
                // Decline button stays that could end the live call.
                SpixiContentPage.broadcastCallBar(currentCallSessionId, SpixiLocalization._SL("global-call-in-call") + " - " + currentCallContact.nickname, currentCallStartedTime);
            }
        }

        public static void onAcceptedCall(byte[] session_id, byte[] data)
        {
            if (!hasSession(session_id))
            {
                return;
            }

            if(currentCallCalleeAccepted)
            {
                return;
            }

            currentCallCodec = Encoding.UTF8.GetString(data);
            currentCallCalleeAccepted = true;
            startVoIPSession();
            if (currentCallContact == null)
                return;
            SpixiContentPage.broadcastCallBar(currentCallSessionId, SpixiLocalization._SL("global-call-in-call") + " - " + currentCallContact.nickname, currentCallStartedTime);
        }

        public static void rejectCall(byte[] session_id)
        {
            if (!hasSession(session_id))
            {
                return;
            }
            // NEVER reject a call that is ALREADY ACCEPTED: a ring that is still on the screen after the
            // answer could send ixian:appReject and end the LIVE call. A decline for an accepted session
            // is ignored.
            if (currentCallAccepted && currentCallCalleeAccepted)
            {
                Logging.warn("rejectCall ignored: the call is already accepted (stale UI).");
                return;
            }
            /* A call that the USER declined is not a missed call. Without this flag endVoIPSession would
             * post a "Missed call" notification at the decline. */
            currentCallDeclinedLocally = true;
            StreamProcessor.sendAppRequestReject(currentCallContact, session_id);
            endVoIPSession();
        }

        public static void onRejectedCall(byte[] session_id)
        {
            if (!hasSession(session_id))
            {
                return;
            }
            currentCallDeclinedRemotely = true;   // endVoIPSession writes the caller's "Call declined" mark
            Logging.info("SND call-tone: busy");
            SPlatformUtils.startDialtone(DialtoneType.busy);
            SpixiContentPage.broadcastHideCallBar();
            endVoIPSession();
        }

        public static void hangupCall(byte[] session_id, bool error = false)
        {
            if (session_id == null)
            {
                session_id = currentCallSessionId;
            }
            // The Hang-up of an old call bar can come with no live session: send no end-session packet
            // for a dead call, and only make sure that the call surface is dismissed.
            if (session_id == null || !hasSession(session_id))
            {
                Logging.warn("hangupCall ignored: no live session (stale UI) — clearing the bars.");
                SpixiContentPage.broadcastHideCallBar();
                return;
            }
            if (error)
            {
                Logging.info("SND call-tone: error");
                SPlatformUtils.startDialtone(DialtoneType.error);
            }
            else
            {
                SPlatformUtils.stopDialtone();
            }
            StreamProcessor.sendAppEndSession(currentCallContact, session_id);
            SpixiContentPage.broadcastHideCallBar();
            endVoIPSession();
        }

        public static void onHangupCall(byte[] session_id)
        {
            if (!hasSession(session_id))
            {
                return;
            }
            SPlatformUtils.stopDialtone();
            SpixiContentPage.broadcastHideCallBar();
            endVoIPSession();
        }

        public static void onData(byte[] session_id, byte[] data)
        {
            if (!hasSession(session_id))
            {
                return;
            }
            if (audioPlayer != null)
            {
                audioPlayer.write(data);
                lastPacketReceivedTime = Clock.getTimestamp();
            }
        }

        public static bool hasSession(byte[] session_id)
        {
            if(currentCallSessionId != null && session_id != null && currentCallSessionId.SequenceEqual(session_id))
            {
                return true;
            }
            return false;
        }

        private static void startLastPacketReceivedCheck()
        {
            lock (lastPacketReceivedLock)
            {
                lastPacketReceivedTime = Clock.getTimestamp();
                if (lastPacketReceivedCheckThread != null)
                {
                    try
                    {
                        lastPacketReceivedCheckThread.Interrupt();
                        lastPacketReceivedCheckThread.Join();
                    }
                    catch (Exception)
                    {
                    }
                    lastPacketReceivedCheckThread = null;
                }
                lastPacketReceivedCheckThread = new Thread(lastPacketReceivedCheck);
                lastPacketReceivedCheckThread.IsBackground = true;
                lastPacketReceivedCheckThread.Start();
            }
        }

        /* The ring timeout. An unanswered call ends after this time on BOTH ends, with the SAME budget, so that
         * the caller's "No answer" and the callee's "Missed call" come together.
         *   caller → hangupCall: the end-session packet, and "No answer";
         *   callee → endVoIPSession ONLY, with no reject packet: the call was MISSED, not declined.
         * The thread ends when the call connects (currentCallStartedTime) or when the session ends. */
        public const int RING_TIMEOUT_SECONDS = 45;

        /* The margin that the stale-call gate (StreamProcessor) adds to the ring budget. The receiver compares
         * its own clock with the SENDER's stamp, and Clock.networkTimeDifference is 0 until a time-synced client
         * connects (so at a cold start, when the gate runs). 120 s covers the usual clock difference of devices
         * and the relay delay, so that a receiver with a fast clock does not refuse a call that rings now. A call
         * that the gate refuses is recorded as a missed call. */
        public const int STALE_CALL_MARGIN_SECONDS = 120;
        static Thread? ringTimeoutThread = null;

        private static void startRingTimeout()
        {
            byte[]? sid = currentCallSessionId;
            if (sid == null)
            {
                return;
            }
            ringTimeoutThread = new Thread(() =>
            {
                try
                {
                    while (true)
                    {
                        Thread.Sleep(1000);
                        byte[]? live = currentCallSessionId;
                        if (live == null || !live.SequenceEqual(sid))
                        {
                            return;                      // session ended or replaced
                        }
                        if (currentCallStartedTime != 0)
                        {
                            return;                      // connected — the media watchdog owns it now
                        }
                        if (Clock.getTimestamp() - currentCallInitiated < RING_TIMEOUT_SECONDS)
                        {
                            continue;
                        }
                        Logging.info("VoIP ring timeout ({0}s) — ending the unanswered call.", RING_TIMEOUT_SECONDS);
                        if (currentCallInitiator)
                        {
                            hangupCall(sid);             // tells the peer + logs "No answer"
                        }
                        else
                        {
                            // Test again under the rule of hangupCall: the session could have ended (and a NEW
                            // call been accepted) between the snapshot and here.
                            if (!hasSession(sid))
                            {
                                return;
                            }
                            endVoIPSession();            // missed, NOT declined (no reject packet)
                        }
                        return;
                    }
                }
                catch (ThreadInterruptedException) { }
                catch (Exception e)
                {
                    Logging.error("Exception in ring timeout: " + e);
                }
            });
            ringTimeoutThread.IsBackground = true;
            ringTimeoutThread.Start();
        }

        private static void lastPacketReceivedCheck()
        {
            try
            {
                while (true)
                {
                    lock (lastPacketReceivedLock)
                    {
                        if (currentCallStartedTime == 0 || lastPacketReceivedTime + 10 <= Clock.getTimestamp())
                        {
                            break;
                        }
                    }
                    Thread.Sleep(1000);
                }
            }
            catch (ThreadInterruptedException)
            {

            }
            catch (Exception e)
            {
                Logging.error("Exception occured in lastPacketReceivedCheck: " + e);
            }
            finally
            {
                lock (lastPacketReceivedLock)
                {
                    lastPacketReceivedCheckThread = null;
                }
                hangupCall(currentCallSessionId, true);
            }
        }

        /* The call controls (1:1): the entry points of CallPage's LOCAL verbs (callMute, callSpeaker, callSilence,
         * callDeclineMsg). Each one tests the session: a card of a dead call or of another call does nothing.
         * None of them signs, moves keys or touches a file. */

        /** The three local controls back to off: at every call START (a tap that raced a teardown on the UI
         *  thread cannot go into the next call) and at the end. */
        private static void resetCallControls(bool closed)
        {
            controlsClosed = closed;
            currentCallMuted = false;
            currentCallSpeaker = false;
            currentCallRingSilenced = false;
            currentCallRingGen = 0;
        }

        /** The setters run on the UI thread (CallPage.onNavigating). broadcastCallState reaches
         *  CallPage.showBar / showRing, which read the avatar file (imageToDataUri) BEFORE they dispatch, so it
         *  runs on the pool and never inline. */
        private static void broadcastControlsAsync()
        {
            System.Threading.Tasks.Task.Run(() => SpixiContentPage.broadcastCallState());
        }

        /** Mute = zeroed PCM, frames keep flowing (see IAudioRecorder.setMuted). Allowed while
         *  dialing too — startVoIPSession applies it when the recorder exists. */
        public static void setMuted(byte[] session_id, bool muted)
        {
            lock (controlLock)   // paired with the recorder hand-over of startVoIPSession
            {
                if (!hasSession(session_id) || controlsClosed)
                {
                    Logging.info("Call: mute {0} ignored (no live call)", muted ? "on" : "off");
                    broadcastControlsAsync();   // echo the real state (the page changed its button at the tap)
                    return;
                }
                currentCallMuted = muted;
                try
                {
                    audioRecorder?.setMuted(muted);
                }
                catch (Exception e)
                {
                    Logging.warn("setMuted: " + e.GetType().Name);
                }
            }
            Logging.info("Call: mute {0}", muted ? "on" : "off");
            broadcastControlsAsync();
        }

        /** Loudspeaker ⇄ ear speaker. Only reachable where the platform cap is on
         *  (SPlatformUtils.callSpeakerRoute, checked in CallPage.onCallControl); the flag follows the platform's answer, so a
         *  refused route never shows as applied. */
        public static void setSpeaker(byte[] session_id, bool on)
        {
            if (!hasSession(session_id))
            {
                // The page changes its button at the tap: a refused tap must echo the real state.
                Logging.info("Call: speaker {0} ignored (no live session)", on ? "on" : "off");
                broadcastControlsAsync();
                return;
            }
            bool applied = true;
            bool ended = false;
            lock (controlLock)
            {
                if (!hasSession(session_id) || controlsClosed)
                {
                    ended = true;   // the call ended while this tap was in flight
                }
                // Before the session starts there is no audio route to change yet — keep the
                // wish; startVoIPSession applies it after the player/recorder set the session.
                else if (audioPlayer != null || audioRecorder != null)
                {
                    applied = SPlatformUtils.setSpeakerphone(on);
                }
                if (applied && !ended)
                {
                    currentCallSpeaker = on;
                }
            }
            // Each arrival is logged and ECHOED, refused or not: the page changes its button at the tap, so
            // the answer of C# must always come back and overwrite it.
            Logging.info("Call: speaker {0} ({1})", on ? "on" : "off", ended ? "ignored, the call ended" : applied ? "applied" : "refused");
            broadcastControlsAsync();
        }

        /** Silence the LOCAL ring only. The call keeps ringing for the caller and the ring timeout still
         *  ends it; Accept / Decline stay live. */
        public static void silenceRinging(byte[] session_id)
        {
            lock (controlLock)   // stopRinging is global: never silence the NEXT ring
            {
                if (!hasSession(session_id) || controlsClosed || currentCallAccepted || currentCallInitiator)
                {
                    return;
                }
                SPlatformUtils.stopRinging();
                currentCallRingSilenced = true;
            }
            Logging.info("Call: ring silenced");
            broadcastControlsAsync();
        }

        /** Decline + one normal chat message to the caller. The text goes over the SAME
         *  path the composer uses (Node.addMessageWithType + sendChatMessage, channel 0):
         *  stored, shown in the chat, delivered like any message: it waits too while the agent
         *  of this chat stops; the call is declined at once in each case.
         *  Refused when the call is not an unanswered INCOMING ring on this session. */
        public static bool rejectCallWithMessage(byte[] session_id, string text)
        {
            if (!hasSession(session_id) || currentCallInitiator
                || (currentCallAccepted && currentCallCalleeAccepted))
            {
                return false;
            }
            string msg = (text ?? "").Trim(new char[] { ' ', '\t', '\r', '\n' });
            if (msg.Length < 1 || msg.Length > DECLINE_MESSAGE_MAX)
            {
                return false;
            }
            Friend? friend = currentCallContact;
            rejectCall(session_id);
            // rejectCall has its own guards: send only if the reject really ended THIS call
            if (friend == null || hasSession(session_id))
            {
                return false;
            }
            try
            {
                SpixiMessage spixi_message = new SpixiMessage(SpixiMessageCode.chat, Encoding.UTF8.GetBytes(msg), 0);
                byte[] spixi_msg_bytes = spixi_message.getBytes();
                FriendMessage? fm = Node.addMessageWithType(null, FriendMessageType.standard, friend.walletAddress, 0, msg, true, null, 0, true, true, spixi_msg_bytes.Length);
                if (fm == null)
                {
                    Logging.error("Decline message could not be stored — not sending it.");
                    return false;
                }
                if (!SAgentWork.hold(friend, spixi_message, fm.id)) CoreStreamProcessor.sendChatMessage(friend, fm, 0);
                Logging.info("Call: declined with a message ({0} chars)", msg.Length);   // length only, never the text
                return true;
            }
            catch (Exception e)
            {
                Logging.error("Decline message failed: " + e.GetType().Name);
                return false;
            }
        }

        public static void setVolume(float volume)
        {
            if(audioPlayer != null)
            {
                audioPlayer.setVolume(volume);
            }
        }
    }
}
