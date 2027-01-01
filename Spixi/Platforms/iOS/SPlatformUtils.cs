using AVFoundation;
using Foundation;
using SPIXI.Interfaces;
using SPIXI.Meta;
using System;
using System.IO;

namespace Spixi
{
    public class SPlatformUtils
    {
        private static AVAudioPlayer? ringtonePlayer;
        private static AVAudioPlayer? dialtonePlayer;

        public static Stream getAsset(string path)
        {
            return new FileStream(Path.Combine(getAssetsPath(), path), FileMode.Open, FileAccess.Read);
        }

        public static string getAssetsBaseUrl()
        {
            return NSBundle.MainBundle.BundlePath + "/";
        }

        public static string getAssetsPath()
        {
            return NSBundle.MainBundle.BundlePath;
        }

        public static string getHtmlBaseUrl()
        {
            return Config.spixiUserFolder + "/html/";
        }

        public static string getHtmlPath()
        {
            return Config.spixiUserFolder + "/html";
        }

        public static void startRinging()
        {
            if (ringtonePlayer != null)
            {
                return;
            }

            try
            {
                bool ring = true;

                AVAudioSession audioSession = AVAudioSession.SharedInstance();
                audioSession.SetCategory(AVAudioSessionCategory.Playback);
                audioSession.SetActive(true);

                if (audioSession.OutputVolume == 0.0f)
                {
                    ring = false;
                }

                if (ring)
                {
                    string ringtonePath = Path.Combine(getAssetsPath(), "sounds/default_ringtone.mp3");
                    NSUrl soundUrl = NSUrl.FromFilename(ringtonePath);

                    ringtonePlayer = AVAudioPlayer.FromUrl(soundUrl)!;
                    ringtonePlayer.NumberOfLoops = -1;
                    ringtonePlayer.PrepareToPlay();
                    ringtonePlayer.Play();
                }
            }
            catch (Exception e)
            {
                Console.WriteLine($"Exception occurred in StartRinging: {e}");
                ringtonePlayer = null;
            }
        }

        /* What this platform can do for the buttons of a call. CallPage gives it to the call page (setCallCaps): a button shows only when it does
         * something here.
         *   callRings        — there is a local ringtone, so "Silence" has a meaning.
         *   callSpeakerRoute — setSpeakerphone below really changes the output. */
        public const bool callRings = true;
        /* Developer builds only: the change of the output is not tested on enough phones yet. A release build hides the button until this is true
         * there too. */
#if SPIXI_DEV_COEXIST
        public const bool callSpeakerRoute = true;
#else
        public const bool callSpeakerRoute = false;
#endif

        /** Loudspeaker on/off: an output-port override on the PlayAndRecord session the
         *  call recorder/player set. Off = no override = the receiver (ear speaker), or a
         *  headset when one is connected. VoIPManager re-applies it after the session
         *  (re)sets the category, which drops an override. */
        public static bool setSpeakerphone(bool on)
        {
            try
            {
                /* The session of a call is PlayAndRecord with MixWithOthers. A session that mixes does not own the output: the override alone gives
                 * no error, and the sound stays on the ear speaker. So the loudspeaker is asked for in the CATEGORY too (DefaultToSpeaker, the other
                 * options stay), then with the override. The log line has the output that the system chose. */
                var session = AVFoundation.AVAudioSession.SharedInstance();
                var opts = AVFoundation.AVAudioSessionCategoryOptions.InterruptSpokenAudioAndMixWithOthers;
                if (on)
                {
                    opts |= AVFoundation.AVAudioSessionCategoryOptions.DefaultToSpeaker;
                }
                NSError? catErr = session.SetCategory(AVFoundation.AVAudioSessionCategory.PlayAndRecord, opts);
                NSError? err;
                session.OverrideOutputAudioPort(
                    on ? AVFoundation.AVAudioSessionPortOverride.Speaker : AVFoundation.AVAudioSessionPortOverride.None, out err);
                string port = "";
                try
                {
                    var outs = session.CurrentRoute?.Outputs;
                    if (outs != null && outs.Length > 0)
                    {
                        port = outs[0].PortType?.ToString() ?? "";
                    }
                }
                catch (Exception) { }
                IXICore.Meta.Logging.info("[SPEAKER] ios want=" + (on ? "on" : "off") + " category=" + (catErr == null ? "ok" : "err") + " override=" + (err == null ? "ok" : "err") + " route=" + port);
                /* The output can change a moment AFTER the override returns: the output that is read here is for the log only and is never the
                 * answer. An old value would tell the page "off" while the loudspeaker is on. */
                return err == null;
            }
            catch (Exception e)
            {
                IXICore.Meta.Logging.warn("setSpeakerphone: " + e.GetType().Name);
                return false;
            }
        }

        public static void stopRinging()
        {
            if (ringtonePlayer == null)
            {
                return;
            }

            ringtonePlayer.Stop();
            ringtonePlayer.Dispose();
            ringtonePlayer = null;
        }

        public static void startDialtone(DialtoneType type)
        {
            try
            {
                stopDialtone();

                string soundFileName = string.Empty;
                bool shouldLoop = false;

                switch (type)
                {
                    case DialtoneType.busy:
                        soundFileName = "sounds/busy_tone.mp3";
                        break;
                    case DialtoneType.dialing:
                        soundFileName = "sounds/dialing_tone.mp3";
                        shouldLoop = true;
                        break;
                    case DialtoneType.error:
                        soundFileName = "sounds/error_tone.mp3";
                        break;
                    default:
                        return;
                }

                string toneFilePath = Path.Combine(getAssetsPath(), soundFileName);
                NSUrl soundUrl = NSUrl.FromFilename(toneFilePath);

                dialtonePlayer = AVAudioPlayer.FromUrl(soundUrl)!;
                dialtonePlayer.Volume = 0.1f;
                dialtonePlayer.NumberOfLoops = shouldLoop ? -1 : 0;  // Loop for dialing, play once for others
                dialtonePlayer.PrepareToPlay();
                dialtonePlayer.Play();
            }
            catch (Exception e)
            {
                Console.WriteLine($"Exception occurred in StartDialtone: {e}");
                dialtonePlayer = null;
            }
        }

        public static void stopDialtone()
        {
            if (dialtonePlayer != null)
            {
                dialtonePlayer.Stop();
                dialtonePlayer.Dispose();
                dialtonePlayer = null;
            }
        }


        /* The effects that sound now. A list and not one field: two effects can overlap (a message that comes while another one is sent), and a
         * player without a reference can be taken by the garbage collector in the middle of its sound. Finished ones are taken out at the next call.
         * A missing file is reported one time (missingEffects): AVAudioPlayer.FromUrl gives null for it. */
        private static readonly System.Collections.Generic.List<AVAudioPlayer> effectPlayers = new();
        private static readonly System.Collections.Generic.HashSet<string> missingEffects = new();
        private static bool isMissingEffect(string filePath)
        {
            lock (missingEffects) { return missingEffects.Contains(filePath); }
        }
        private static void markMissingEffect(string filePath)
        {
            lock (missingEffects) { missingEffects.Add(filePath); }
        }

        public static void playEffect(string filePath)
        {
            try
            {
                if (isMissingEffect(filePath))
                {
                    return;   // see missingEffects
                }
                string full = Path.Combine(getAssetsPath(), filePath);
                if (!File.Exists(full))
                {
                    // One line for each file.
                    if (!isMissingEffect(filePath))
                    {
                        Console.WriteLine("playEffect(" + filePath + ") skipped: asset not found");
                    }
                    markMissingEffect(filePath);
                    return;
                }
                lock (effectPlayers)
                {
                    // Reap finished players before adding another.
                    for (int i = effectPlayers.Count - 1; i >= 0; i--)
                    {
                        if (!effectPlayers[i].Playing)
                        {
                            try { effectPlayers[i].Dispose(); } catch (Exception) { }
                            effectPlayers.RemoveAt(i);
                        }
                    }
                    var player = AVAudioPlayer.FromUrl(NSUrl.FromFilename(full));
                    if (player == null)
                    {
                        return;
                    }
                    player.NumberOfLoops = 0;
                    player.PrepareToPlay();
                    player.Play();
                    effectPlayers.Add(player);
                }
            }
            catch (Exception e)
            {
                Console.WriteLine("playEffect(" + filePath + ") skipped: " + e.GetType().Name);
            }
        }

        // Only Android paints behind the system bars: nothing to do here. The parameters are there so that the shared code compiles.
        public static void setEdgeToEdge(string surfaceColor = null, string topColor = null)
        {

        }

    }
}
