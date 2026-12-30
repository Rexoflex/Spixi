using IXICore.Meta;
using Microsoft.Maui.ApplicationModel;
using ObjCRuntime;
using System;
using System.Runtime.InteropServices;

namespace Spixi
{
    public class SSystemAlert
    {
        public static void displayAlert(string title, string message, string cancel)
        {

        }

        [DllImport("/usr/lib/libobjc.dylib", EntryPoint = "objc_msgSend")]
        private static extern IntPtr msgSendPtr(IntPtr receiver, IntPtr selector);

        [DllImport("/usr/lib/libobjc.dylib", EntryPoint = "objc_msgSend")]
        private static extern byte msgSendByte(IntPtr receiver, IntPtr selector);

        [DllImport("/usr/lib/libobjc.dylib", EntryPoint = "objc_msgSend")]
        private static extern nint msgSendNintNuint(IntPtr receiver, IntPtr selector, nuint arg);

        /// <summary>NSInformationalRequest — ONE bounce (NSCriticalRequest = 0 bounces until the
        /// user activates the app; the Windows twin flashes until foreground, but a Dock that keeps
        /// jumping for a chat message is louder than a Mac user expects).</summary>
        private const nuint NSInformationalRequest = 10;

        /// <summary>
        /// The icon in the Dock jumps ONE time, as the taskbar flashes on Windows (Platforms/Windows/SSystemAlert.cs). Node calls this for each new
        /// message; it does something ONLY while the app is not the active one. UIKit on the Mac has no call for it, so this goes to NSApplication
        /// through the Objective-C runtime: <c>[[NSApplication sharedApplication] requestUserAttention:10]</c>. An error writes one log line with its
        /// type.
        /// </summary>
        public static void flash()
        {
            MainThread.BeginInvokeOnMainThread(() =>
            {
                try
                {
                    IntPtr cls = Class.GetHandle("NSApplication");
                    if (cls == IntPtr.Zero)
                    {
                        return;
                    }
                    IntPtr app = msgSendPtr(cls, Selector.GetHandle("sharedApplication"));
                    if (app == IntPtr.Zero)
                    {
                        return;
                    }
                    if (msgSendByte(app, Selector.GetHandle("isActive")) != 0)
                    {
                        return;
                    }
                    msgSendNintNuint(app, Selector.GetHandle("requestUserAttention:"), NSInformationalRequest);
                }
                catch (Exception e)
                {
                    Logging.warn("[NOTIFDIAG] mac dock bounce threw: " + e.GetType().Name);
                }
            });
        }
    }
}
