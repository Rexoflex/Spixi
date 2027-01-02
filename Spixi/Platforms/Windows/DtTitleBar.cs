/* The title bar on Windows is the one of Windows: this file only sets the caption "Spixi" (App.CreateWindow). ⚠ Do not paint the root of the window
 * or the title bar: in the light theme the white caption then stands on a light ground. Never throws; an error is logged by its type only. */
using IXICore.Meta;
using System;

namespace SPIXI
{
    public static class DtTitleBar
    {
        public static void onCreateWindow(Microsoft.Maui.Controls.Window window)
        {
            try
            {
                window.Title = DtTitleBarRules.Title;
            }
            catch (Exception ex)
            {
                Logging.warn("[TITLEBAR] titlebar create failed: " + ex.GetType().Name);
            }
        }
    }
}
