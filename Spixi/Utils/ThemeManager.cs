using Microsoft.Maui.ApplicationModel;
using Microsoft.Maui.Controls;
using Microsoft.Maui.Graphics;
using Microsoft.Maui.Storage;
using SPIXI.Lang;

namespace SPIXI
{
    public enum ThemeAppearance
    {
        automatic = 0,
        light = 1,
        dark = 2
    }

    public static class ThemeManager
    {
        private static ThemeAppearance activeAppearance = ThemeAppearance.automatic;
        private static string activeTheme = "spixiui";

        // The OS theme, resolved. "automatic" means FOLLOW THE OS,
        // so it must NOT be read off UserAppTheme: App.xaml.cs now keeps that
        // Unspecified for the whole session (a concrete value freezes
        // Application.RequestedTheme, and MAUI then never raises
        // RequestedThemeChanged — that is what killed the OS-follow path). With
        // UserAppTheme Unspecified, RequestedTheme IS the platform theme; reading it
        // also stays correct if a later change ever pins UserAppTheme again.
        // Unspecified (very early boot, before the platform reports) reads as light,
        // exactly as the old code did — the boot theme event corrects it.
        private static bool isPlatformDark()
        {
            return Application.Current?.RequestedTheme == AppTheme.Dark;
        }

        public static bool loadTheme(string name, ThemeAppearance appearance)
        {
            activeAppearance = appearance;
            applyMacWindowAppearance();   // BEFORE isPlatformDark() — an override would otherwise be read back as the OS theme
            string appearance_name = appearance switch
            {
                ThemeAppearance.dark => "dark",
                ThemeAppearance.automatic => isPlatformDark() ? "dark" : "light",
                _ => "light"
            };

            activeTheme = name;
            activeAppearance = appearance;

            Preferences.Default.Set("appearance", (int)activeAppearance);
            SpixiLocalization.addCustomString("SpixiThemeName", appearance_name);
            // The second carrier, SpixiThemeMode ("<theme>-<appearance>.css"), is gone: nothing reads it.
            // SpixiThemeName stays: the shells read it.

            return true;
        }

        /* On the Mac the title bar is drawn in the WINDOW's appearance, which follows macOS; with the app in Light and macOS
         * in Dark the title would be white on the app's light ground. So the window takes the APP's pick: Light → Light,
         * Dark → Dark, System → Unspecified (follow macOS, as the app does). Called by loadTheme (boot, every pick, every
         * OS flip under System) and when the window is created (App.CreateWindow): at boot loadTheme runs before any
         * window exists. Mac only; does nothing elsewhere. Never throws. */
        public static void applyMacWindowAppearance()
        {
#if MACCATALYST
            void apply()
            {
                try
                {
                    UIKit.UIUserInterfaceStyle style = activeAppearance switch
                    {
                        ThemeAppearance.light => UIKit.UIUserInterfaceStyle.Light,
                        ThemeAppearance.dark => UIKit.UIUserInterfaceStyle.Dark,
                        _ => UIKit.UIUserInterfaceStyle.Unspecified
                    };
                    foreach (UIKit.UIScene scene in UIKit.UIApplication.SharedApplication.ConnectedScenes)
                    {
                        if (scene is UIKit.UIWindowScene ws)
                        {
                            foreach (UIKit.UIWindow w in ws.Windows)
                            {
                                w.OverrideUserInterfaceStyle = style;
                            }
                        }
                    }
                }
                catch (System.Exception) { }
            }
            if (MainThread.IsMainThread)
            {
                apply();
            }
            else
            {
                MainThread.BeginInvokeOnMainThread(apply);
            }
#endif
        }

        public static bool changeAppearance(ThemeAppearance newAppearance)
        {
            return loadTheme(activeTheme, newAppearance);
        }

        public static ThemeAppearance getActiveAppearance()
        {
            return activeAppearance;
        }

        // Temporary function to handle Android appearance changes. Will be removed in the future
        public static string getActiveAppearanceString()
        {
            if (activeAppearance == ThemeAppearance.dark)
            {
                return "spixiui-dark";
            }
            else if (activeAppearance == ThemeAppearance.automatic)
            {
                if (isPlatformDark())
                    return "spixiui-dark";
            }

            return "spixiui-light";
        }


        public static string getBackgroundColorString()
        {
            if (getActiveAppearanceString() == "spixiui-light")
                return "#223766";
            return "#0B1219";
        }

        public static Color getBackgroundColor()
        {
            return Color.FromArgb(getBackgroundColorString());
        }

        // The SCREEN SURFACE of the shells. MUST match the shells' instant background (src/shells/*:
        // html{background:#f9fafb} / [data-theme=dark]{#13171b}, the mirror of --surface-screen), so that the native
        // frame shown before the WebView paints looks like the shell that follows. THEME-AWARE: a fixed dark value
        // breaks light mode. getBackgroundColor() above keeps the LEGACY launch-blue values for the legacy call sites
        // (WalletSentPage); do not repoint those here.
        // The ACTIVE appearance resolved to the shell theme name ("light" / "dark") is the single C#-side truth handed
        // to the WebViews (the *SL{SpixiThemeName} boot substitution and the live "setTheme" push). Shells must NOT
        // derive "auto" from matchMedia again: the WebView's prefers-color-scheme can disagree with the app theme.
        public static string getResolvedAppearanceName()
        {
            return getActiveAppearanceString() == "spixiui-light" ? "light" : "dark";
        }

        public static string getSurfaceColorString()
        {
            if (getResolvedAppearanceName() == "light")
                return "#f9fafb";
            return "#13171b";
        }

        public static Color getSurfaceColor()
        {
            return Color.FromArgb(getSurfaceColorString());
        }

        /* The WALLET HERO surface — the colour the
         * home shell actually paints under the status bar while the Wallet tab is open.
         * Mirrors tokens.css --surface-hero: --primary-600 (#3050bd) in light,
         * --primary-800 (#192853) in dark. Both are dark enough to demand LIGHT bar
         * glyphs, which is the rule: the wallet and the launch flow always
         * carry white glyphs, every other screen follows the app theme.
         * The hero also paints --gradient-hero-overlay on top, which only darkens it —
         * so this base value can never flip the luminance decision the wrong way. */
        public static string getHeroColorString()
        {
            if (getResolvedAppearanceName() == "light")
                return "#3050bd";
            return "#192853";
        }

    }
}
