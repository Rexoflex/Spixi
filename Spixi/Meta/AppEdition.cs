/* What differs in C# between Spixi and Spixi Next: this file, and nothing else. Spixi Next is the build with -p:SpixiNext=true
 * (SpixiNext.targets sets the word SPIXI_NEXT, the app id and the icon): a second app beside Spixi on the same phone or PC, with an
 * account and stores of its own. Packet: docs/be-review-pack/P188-spixi-next.md. No MAUI and no Core type stands here: scripts/csh compiles this file. */
namespace SPIXI.Meta
{
    public static class AppEdition
    {
#if SPIXI_NEXT
        public const string Name = "Spixi Next";
        public const string WindowsInstanceKey = "SpixiNextDesktopApp";
        public const string AndroidStorePage = "https://play.google.com/store/apps/details?id=com.ixilabs.spixi.next";
        public const string UpdateHelpPage = AndroidStorePage;

        /** False here: what belongs to the Spixi of the stores is off. That is the update check (its file holds the version of that app), the question for
         *  a rating, and the move of an old wallet file out of the Documents folder, which both apps see on a PC. */
        public static bool IsStoreSpixi => false;

        /** The version on the About page. The page takes a leading "spixi-" away and shows letters, digits and . + - only, so no space is possible. */
        public static string aboutVersion(string version) => version.Replace("spixi-", "spixi-Spixi-Next-");
#else
        public const string Name = "Spixi";
        public const string WindowsInstanceKey = "SpixiDesktopApp";
        public const string AndroidStorePage = "https://play.google.com/store/apps/details?id=com.ixilabs.spixi&reviewId=0";
        public const string UpdateHelpPage = "https://www.spixi.io/download.html";   // one page for the stores, the APK and desktop
        public static bool IsStoreSpixi => true;
        public static string aboutVersion(string version) => version;
#endif

        /** The folder of the account under the personal folder, and on Windows the folder of the page store under the local app data. Only Windows needs a
         *  second name. On Android and the iPhone the folder is private to each app, and on Android the backup rules and the shared paths
         *  (Resources/xml) name "Spixi": with another name there the chats would go into the backup of the phone. */
#if SPIXI_NEXT && WINDOWS
        public const string DataFolder = "Spixi Next";
#else
        public const string DataFolder = "Spixi";
#endif
    }
}
