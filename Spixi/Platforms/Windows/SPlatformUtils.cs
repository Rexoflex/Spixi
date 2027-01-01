using IXICore.Meta;
using Microsoft.Maui.Storage;
using NAudio.Wave;
using SPIXI.Interfaces;
using SPIXI.Meta;
using System;
using System.IO;
using System.Threading.Tasks;

namespace Spixi
{
    public class SPlatformUtils
    {
        static IWavePlayer? ringtonePlayer = null;
        static IWavePlayer? dialtonePlayer = null;
        static WaveStream? ringtoneStream = null;
        static WaveStream? dialtoneStream = null;

        public static Stream getAsset(string path)
        {
            Task<Stream> task = Task.Run<Stream>(async () => await FileSystem.Current.OpenAppPackageFileAsync(path));
            return task.Result;
        }

        public static string getAssetsBaseUrl()
        {
            return "pack://siteoforigin:,,,/";
        }

        public static string getAssetsPath()
        {
            return System.AppDomain.CurrentDomain.BaseDirectory;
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
                ringtonePlayer = playSoundFromAssets("sounds/default_ringtone.mp3", true);
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred in startRinging: " + e);
                ringtonePlayer = null;
            }
        }

        /* What this platform can do for the buttons of a call. CallPage gives it to the call page (setCallCaps): a button shows only when it does
         * something here.
         *   callRings        — there is a local ringtone, so "Silence" has a meaning.
         *   callSpeakerRoute — setSpeakerphone below really changes the output. */
        public const bool callRings = true;
        public const bool callSpeakerRoute = false;   // a desktop has no ear speaker — the button is hidden

        public static bool setSpeakerphone(bool on)
        {
            return false;
        }

        public static void stopRinging()
        {
            if (ringtonePlayer == null)
            {
                return;
            }

            try
            {
                ringtonePlayer.Stop();
                ringtoneStream?.Dispose();
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred while stopping the ringtone: " + e);
            }
            finally
            {
                ringtonePlayer.Dispose();
                ringtonePlayer = null;
            }
        }

        public static void startDialtone(DialtoneType type)
        {
            try
            {
                stopDialtone();
                string toneFile = string.Empty;
                bool shouldLoop = false;

                switch (type)
                {
                    case DialtoneType.busy:
                        toneFile = "sounds/busy_tone.mp3";
                        break;
                    case DialtoneType.dialing:
                        toneFile = "sounds/dialing_tone.mp3";
                        shouldLoop = true;
                        break;
                    case DialtoneType.error:
                        toneFile = "sounds/error_tone.mp3";
                        break;
                    default:
                        return;
                }

                dialtonePlayer = playSoundFromAssets(toneFile, shouldLoop);
                dialtonePlayer.Volume = 0.1f;
            }
            catch (Exception e)
            {
                Logging.error("Exception occurred in startDialtone: " + e);
                dialtonePlayer = null;
            }
        }

        public static void stopDialtone()
        {
            if (dialtonePlayer != null)
            {
                dialtonePlayer.Stop();
                dialtoneStream?.Dispose();
                dialtonePlayer.Dispose();
                dialtonePlayer = null;
            }
        }

        /* The effects that are not in the app: a missing file is reported one time, then each later call returns at once. playEffect plays ONE short
         * sound. Nobody stops it, so it releases its own player and reader at the end (PlaybackStopped). `new Mp3FileReader` throws for a missing
         * file: so the file is looked for first. */
        private static readonly System.Collections.Generic.HashSet<string> missingEffects = new();
        private static bool isMissing(string filePath)
        {
            lock (missingEffects) { return missingEffects.Contains(filePath); }
        }
        private static void markMissing(string filePath)
        {
            lock (missingEffects) { missingEffects.Add(filePath); }
        }

        public static void playEffect(string filePath)
        {
            try
            {
                if (isMissing(filePath))
                {
                    return;   // see missingEffects
                }
                string fullPath = Path.Combine(getAssetsPath(), filePath);
                if (!File.Exists(fullPath))
                {
                    /* One line for each file. */
                    if (!isMissing(filePath))
                    {
                        Logging.warn("playEffect(" + filePath + ") skipped: asset not found");
                    }
                    markMissing(filePath);
                    return;
                }
                /* PlaybackStopped comes only after Play() has really STARTED. When Init or Play throws, the catch below releases both: else the file
                 * would stay open and locked after each message. */
                Mp3FileReader? reader = null;
                WaveOutEvent? player = null;
                try
                {
                    reader = new Mp3FileReader(fullPath);
                    player = new WaveOutEvent();
                    var capturedReader = reader;
                    var capturedPlayer = player;
                    capturedPlayer.PlaybackStopped += (s, e) =>
                    {
                        try { capturedPlayer.Dispose(); } catch (Exception) { }
                        try { capturedReader.Dispose(); } catch (Exception) { }
                    };
                    capturedPlayer.Init(capturedReader);
                    capturedPlayer.Play();
                }
                catch (Exception)
                {
                    try { player?.Dispose(); } catch (Exception) { }
                    try { reader?.Dispose(); } catch (Exception) { }
                    throw;
                }
            }
            catch (Exception e)
            {
                bool firstMiss = !isMissing(filePath);
                markMissing(filePath);
                /* warn, not trace: the log level of the app drops trace. One line for each file, because the miss is noted. */
                if (firstMiss)
                {
                    Logging.warn("playEffect(" + filePath + ") skipped: " + e.GetType().Name);
                }
            }
        }


        private static IWavePlayer playSoundFromAssets(string filePath, bool loop = false)
        {
            string fullPath = Path.Combine(getAssetsPath(), filePath);
            IWavePlayer player = new WaveOutEvent();
            WaveStream mp3Reader = new Mp3FileReader(fullPath);

            if (loop)
            {
                player.Init(new LoopStream(mp3Reader));
            }
            else
            {
                player.Init(mp3Reader);
            }

            player.Play();
            return player;
        }

        // Only Android paints behind the system bars: nothing to do here. The parameters are there so that the shared code compiles.
        public static void setEdgeToEdge(string surfaceColor = null, string topColor = null)
        {

        }
    }

    public class LoopStream : WaveStream
    {
        private readonly WaveStream sourceStream;

        public LoopStream(WaveStream sourceStream)
        {
            this.sourceStream = sourceStream;
        }

        public override WaveFormat WaveFormat => sourceStream.WaveFormat;

        public override long Length => long.MaxValue;

        public override long Position
        {
            get => sourceStream.Position;
            set => sourceStream.Position = value;
        }

        public override int Read(byte[] buffer, int offset, int count)
        {
            int read = sourceStream.Read(buffer, offset, count);
            if (read == 0)
            {
                sourceStream.Position = 0;
                read = sourceStream.Read(buffer, offset, count);
            }
            return read;
        }
    }
}
