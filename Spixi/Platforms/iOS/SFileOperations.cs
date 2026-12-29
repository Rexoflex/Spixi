using Foundation;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using UIKit;

namespace Spixi
{
    public class FileInteractionDelegate : UIDocumentInteractionControllerDelegate
    {
        UIViewController parent;

        public FileInteractionDelegate(UIViewController controller)
        {
            parent = controller;
        }

        public override UIViewController ViewControllerForPreview(UIDocumentInteractionController controller)
        {
            return parent;
        }
    }

    public class SFileOperations
    {
        public static void open(string filepath)
        {
            var viewController = GetVisibleViewController();
            if (viewController == null)
            {
                return;
            }

            var previewController = UIDocumentInteractionController.FromUrl(NSUrl.FromFilename(filepath));
            previewController.Delegate = new FileInteractionDelegate(viewController);
            previewController.PresentPreview(true);
        }

        public static Task share(string filepath, string title)
        {
            shareSheet(GetVisibleViewController()!, new NSObject[] { NSObject.FromObject(title), NSUrl.FromFilename(filepath) });
            return Task.FromResult(true);
        }

        private static void shareSheet(UIViewController vc, NSObject[] items)
        {
            var activityController = new UIActivityViewController(items, null);
            if (activityController.PopoverPresentationController != null)
            {
                activityController.PopoverPresentationController.SourceView = vc.View;
            }
            vc.PresentViewControllerAsync(activityController, true);
        }

        /** Share only: the sheet has "Save Image" (for one photo and for several), so a Save of our own would open the same window. */
        public const string PhotoCaps = ",sharePhotos";
        public static Task<(int done, int failed)> savePhotos(List<(string path, string name)> files) => sharePhotos(files);

        /** The files alone, with no title beside them: a text item can hide "Save Image". No page to show it on = nothing was shared. */
        public static Task<(int done, int failed)> sharePhotos(List<(string path, string name)> files)
        {
            UIViewController? vc = GetVisibleViewController();
            if (vc == null) return Task.FromResult((0, files.Count));
            shareSheet(vc, files.ConvertAll(f => (NSObject)NSUrl.FromFilename(f.path)).ToArray());
            return Task.FromResult((files.Count, 0));
        }

        /** share() returns while the sheet is open and never hears its end. */
        static async Task<string> shareWithAnswer(string filepath, string title)
        {
            await share(filepath, title);
            return SPIXI.BackupSaveRules.Unknown;
        }

        public static Task<string> shareBackup(string filepath, string title) => shareWithAnswer(filepath, title);
        public static Task<string> savePhoto(string filepath, string name) => shareWithAnswer(filepath, name);

        static UIViewController? GetVisibleViewController()
        {
            if (UIDevice.CurrentDevice.CheckSystemVersion(13, 0))
            {
                var windowScene = UIApplication.SharedApplication.ConnectedScenes
                    .OfType<UIWindowScene>()
                    .FirstOrDefault(x => x.ActivationState == UISceneActivationState.ForegroundActive);

                var keyWindow = windowScene?.Windows?.FirstOrDefault(x => x.IsKeyWindow);
                if (keyWindow?.RootViewController is UINavigationController navController)
                {
                    return navController.VisibleViewController ?? navController.TopViewController;
                }
            }
            else
            {
                var keyWindow = UIApplication.SharedApplication.KeyWindow;
                if (keyWindow?.RootViewController is UINavigationController fallbackNavController)
                {
                    return fallbackNavController.VisibleViewController ?? fallbackNavController.TopViewController;
                }
            }

            return null;
        }

    }
}
