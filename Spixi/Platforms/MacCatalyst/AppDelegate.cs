using Foundation;
using IXICore.Meta;
using Microsoft.Maui;
using Microsoft.Maui.Hosting;
using SPIXI;
using SPIXI.Lang;
using SPIXI.Meta;
using System.IO;
using UIKit;

namespace Spixi;

[Register("AppDelegate")]
public class AppDelegate : MauiUIApplicationDelegate
{
	protected override MauiApp CreateMauiApp() => MauiProgram.CreateMauiApp();

    public override bool FinishedLaunching(UIApplication app, NSDictionary options)
    {
        UIApplication.SharedApplication.SetMinimumBackgroundFetchInterval(UIApplication.BackgroundFetchIntervalMinimum);

        prepareStorage();

        SpixiLocalization.addCustomString("Platform", "Xamarin-Mac");

        bool launched = base.FinishedLaunching(app, options);
        SystemBackupList.applyApple();   // Time Machine leaves the same names out as the iPhone's backup
        return launched;
    }

    private void prepareStorage()
    {
        string source_html = Path.Combine(NSBundle.MainBundle.BundlePath, "Contents/Resources/html");
        string dest_html = Path.Combine(Config.spixiUserFolder, "html");

        if (!Directory.Exists(dest_html))
        {
            Directory.CreateDirectory(dest_html);
        }

        prepareSymbolicLinks(new DirectoryInfo(source_html), new DirectoryInfo(dest_html));
    }

    // Cleans up and links contents of the source directory to target directory.
    private static void prepareSymbolicLinks(DirectoryInfo source, DirectoryInfo target)
    {
        var fm = new NSFileManager();
        fm.ChangeCurrentDirectory(target.FullName);

        NSError ns_error = new NSError();

        foreach (DirectoryInfo dir in source.GetDirectories())
        {
            var tmp_path = Path.Combine(target.FullName, dir.Name);
            if (Directory.Exists(tmp_path))
            {
                Directory.Delete(tmp_path, true);
            }
            if (File.Exists(tmp_path))
            {
                File.Delete(tmp_path);
            }
            fm.CreateSymbolicLink(dir.Name, dir.FullName, out ns_error);
        }

        foreach (FileInfo file in source.GetFiles())
        {
            var tmp_path = Path.Combine(target.FullName, file.Name);
            if (Directory.Exists(tmp_path))
            {
                Directory.Delete(tmp_path, true);
            }
            if (File.Exists(tmp_path))
            {
                File.Delete(tmp_path);
            }
            fm.CreateSymbolicLink(file.Name, file.FullName, out ns_error);
        }
    }

    public override void WillTerminate(UIApplication uiApplication)
    {
        IxianHandler.shutdown();
        base.WillTerminate(uiApplication);
    }

    /* A log line about the Edit menu, for the search of a paste that does not work in a page: on the Mac ⌘V is a command of that menu. Spixi makes no
     * menu of its own, so the standard one should be there (edit=True paste=True). One line each time the main menu is made, after MAUI. Two bools,
     * no data of the user. ContactNewPage has the second line: `[M5] add-contact pasteboard hasStrings=`. */
    public override void BuildMenu(IUIMenuBuilder builder)
    {
        base.BuildMenu(builder);
        try
        {
            if (builder.System != UIMenuSystem.MainSystem) return;
            bool hasEdit = builder.GetMenu(UIMenuIdentifier.Edit.GetConstant()) != null;
            bool hasPaste = builder.GetCommand(new ObjCRuntime.Selector("paste:"), null) != null;
            Logging.info("[M5] main menu edit=" + hasEdit + " paste=" + hasPaste);
        }
        catch (System.Exception e)
        {
            Logging.warn("[M5] menu probe failed: " + e.GetType().Name);
        }
    }

}
