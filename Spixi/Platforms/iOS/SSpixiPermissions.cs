using AVFoundation;

namespace Spixi
{
    public class SSpixiPermissions
    {
        public static void requestAudioRecordingPermissions()
        {
            AVAudioSession av_session = AVAudioSession.SharedInstance();
            if (av_session != null)
            {
                av_session.RequestRecordPermission(delegate (bool granted)
                {

                });
            }
        }

        // The answer now, for the test at the accept of a call: the question above returns while the dialog of the system is still open.
        // "Not asked yet" counts as no: the question is asked, the call goes on ringing, and a second tap on Accept comes after the answer.
        public static bool hasAudioRecordingPermissions()
        {
            try
            {
                return AVAudioSession.SharedInstance()?.RecordPermission == AVAudioSessionRecordPermission.Granted;
            }
            catch
            {
                return false;
            }
        }
    }
}
