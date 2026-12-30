using Foundation;
using SPIXI.Interfaces;
using SPIXI.Meta;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Spixi
{
    public class SPlatformUtils
    {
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
            return NSBundle.MainBundle.BundlePath + "/Contents/Resources/";
        }

        public static string getHtmlBaseUrl()
        {
            return Config.spixiUserFolder + "/html/";
        }

        public static string getHtmlPath()
        {
            return Config.spixiUserFolder + "/html";
        }

        /* The ringtone: the file of the app (Resources/Raw/sounds/default_ringtone.mp3) on an AVAudioPlayer, again and again until stopRinging. A
         * missing file or an error of the player leaves the call silent; the call itself goes on. */
        private static AVFoundation.AVAudioPlayer? ringtonePlayer = null;
        private static readonly object ringLock = new object();

        public static void startRinging()
        {
            lock (ringLock)
            {
                if (ringtonePlayer != null)
                {
                    return;
                }
                try
                {
                    string ringtonePath = Path.Combine(getAssetsPath(), "sounds/default_ringtone.mp3");
                    if (!File.Exists(ringtonePath))
                    {
                        IXICore.Meta.Logging.warn("startRinging: the ring file is not in the bundle");
                        return;
                    }
                    AVFoundation.AVAudioPlayer? p = AVFoundation.AVAudioPlayer.FromUrl(NSUrl.FromFilename(ringtonePath));
                    if (p == null)
                    {
                        return;
                    }
                    p.NumberOfLoops = -1;
                    p.PrepareToPlay();
                    p.Play();
                    ringtonePlayer = p;
                }
                catch (Exception e)
                {
                    IXICore.Meta.Logging.warn("startRinging: " + e.GetType().Name);
                    ringtonePlayer = null;
                }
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
            lock (ringLock)
            {
                if (ringtonePlayer == null)
                {
                    return;
                }
                try
                {
                    ringtonePlayer.Stop();
                    ringtonePlayer.Dispose();
                }
                catch (Exception) { }
                ringtonePlayer = null;
            }
        }

        public static void startDialtone(DialtoneType type)
        {
        }

        public static void stopDialtone()
        {
        }

        /* No sound effects on the Mac: as startDialtone and stopDialtone above, this does nothing. It is here so that SSounds compiles for every
         * platform. */
        public static void playEffect(string filePath)
        {
        }

        // Only Android paints behind the system bars: nothing to do here. The parameters are there so that the shared code compiles.
        public static void setEdgeToEdge(string surfaceColor = null, string topColor = null)
        {

        }
    }
}
