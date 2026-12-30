
namespace Spixi
{
    public class SSpixiPermissions
    {
        public static void requestAudioRecordingPermissions()
        {

        }

        // Windows has no question for the microphone here: always yes.
        public static bool hasAudioRecordingPermissions()
        {
            return true;
        }
    }
}
