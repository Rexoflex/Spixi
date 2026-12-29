using IXICore.Meta;
using System;

namespace SPIXI.Meta
{
    /// <summary>
    /// In-app sound effects: one for an outgoing chat message and one for an incoming one.
    ///
    /// The platform call is the static `SPlatformUtils` class of each Platforms/ folder (not the interface
    /// Interfaces/IPlatformUtils.cs, which no class implements); this class is its single caller for these effects.
    ///
    /// The files (Spixi/Resources/Raw/sounds/):
    ///   sounds/message_sent.mp3      — an outgoing chat message
    ///   sounds/message_received.mp3  — an incoming chat message
    /// A file that is not there plays nothing: the platform layer reports a missing asset once and returns.
    ///
    /// Transactions make NO sound: transactionVerified fires for every historical transaction of a restored account,
    /// and for a sent one it fires on settlement, not on the send. See SpixiTransactionInclusionCallbacks.
    ///
    /// The switch is the `inAppSounds` preference on the Notifications screen. It is per device, because MAUI
    /// Preferences are per install.
    /// </summary>
    public static class SSounds
    {
        public const string MessageSent = "sounds/message_sent.mp3";
        public const string MessageReceived = "sounds/message_received.mp3";

        /// <summary>
        /// Play a one-shot effect, if in-app sounds are on and the asset exists.
        /// Never throws: a sound is decoration, and it must not be able to take down the
        /// message-receive path it is called from.
        /// </summary>
        public static void play(string assetPath)
        {
            try
            {
                if (!SNotificationPrefs.inAppSounds)
                {
                    return;
                }
                /* Every effect that is about to play NAMES ITSELF in the log ("SND play: <asset>"). The other sound
                 * sources have their own lines: four "SND call-tone: …" lines at the VoIPManager triggers, one
                 * "SND notif attempt: …" line at the local-notification site of Node.cs, and the BACKGROUND push lanes
                 * under [NOTIFDIAG]. This line stands AFTER the preference gate, so a muted app logs nothing. Info level:
                 * the shipped logVerbosity drops trace. It logs ATTEMPTS only: no line means "we played nothing", not
                 * "nothing happened". */
                Logging.info("SND play: " + assetPath);
                Spixi.SPlatformUtils.playEffect(assetPath);
            }
            catch (Exception e)
            {
                /* warn, not trace: the shipped logVerbosity (info | warn | error) drops trace. The platform layer
                 * remembers a missing asset and reports it once; what reaches THIS catch is a real fault. */
                Logging.warn("SSounds.play(" + assetPath + ") failed: " + e.GetType().Name);
            }
        }

        public static void messageSent() { play(MessageSent); }
        public static void messageReceived() { play(MessageReceived); }
        /* Transactions have no sound methods: see the class comment. */
    }
}
