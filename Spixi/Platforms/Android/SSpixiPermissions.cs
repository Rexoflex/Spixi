using Android;
using AndroidX.Core.Content;
using IXICore.Meta;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Spixi
{
    public class SSpixiPermissions
    {
        static int recordAudioPermissionRequest = 1;

        public static void requestAudioRecordingPermissions()
        {
            try
            {
                /* The CHECK takes the context of the process: a call can come when there is no activity (SPlatformUtils.appContext). */
                if (PermissionChecker.CheckSelfPermission(SPlatformUtils.appContext(), Manifest.Permission.RecordAudio) != PermissionChecker.PermissionGranted)
                {
                    // The QUESTION needs an activity: only an activity can show the dialog. Without one the test at the accept
                    // (hasAudioRecordingPermissions) decides.
                    MainActivity? activity = MainActivity.Instance;
                    if (activity == null)
                    {
                        Logging.warn("Audio recording permission is not granted, and there is no Activity to request it on (#573).");
                        return;
                    }
                    activity.RequestPermissions(new string[] { Manifest.Permission.RecordAudio }, recordAudioPermissionRequest);
                }
            }
            catch (Exception e)
            {
                Logging.error("Exception occured while requesting permissions for audio recording: " + e);
            }
        }

        // The answer now, for the test at the accept of a call: the question above returns while the dialog of the system is still open.
        public static bool hasAudioRecordingPermissions()
        {
            try
            {
                // With the context of the process, so that the answer is right with no activity too.
                return PermissionChecker.CheckSelfPermission(SPlatformUtils.appContext(), Manifest.Permission.RecordAudio) == PermissionChecker.PermissionGranted;
            }
            catch (Exception)
            {
                return false;
            }
        }
    }
}
