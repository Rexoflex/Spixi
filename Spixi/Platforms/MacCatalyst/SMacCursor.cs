using IXICore.Meta;
using ObjCRuntime;
using System;
using System.Runtime.InteropServices;

namespace Spixi
{
    /// <summary>
    /// The ↔ cursor over the divider between the panes of HomePage: without it nothing says that the thin grip can be dragged. UIKit on the Mac has
    /// no such cursor, so this calls NSCursor of AppKit through the Objective-C runtime. It is pushed while the pointer is over the grip and popped
    /// when it leaves; a flag keeps the two in pairs. An error writes one log line with its type.
    /// </summary>
    public static class SMacCursor
    {
        [DllImport("/usr/lib/libobjc.dylib", EntryPoint = "objc_msgSend")]
        private static extern IntPtr msgSendPtr(IntPtr receiver, IntPtr selector);

        [DllImport("/usr/lib/libobjc.dylib", EntryPoint = "objc_msgSend")]
        private static extern void msgSendVoid(IntPtr receiver, IntPtr selector);

        private static bool pushed = false;
        /// Is the pointer over the grip? A drag that ends there keeps the cursor.
        public static bool hovered = false;

        public static void pushResizeLeftRight()
        {
            try
            {
                if (pushed) return;
                IntPtr cls = Class.GetHandle("NSCursor");
                if (cls == IntPtr.Zero) return;
                IntPtr cursor = msgSendPtr(cls, Selector.GetHandle("resizeLeftRightCursor"));
                if (cursor == IntPtr.Zero) return;
                msgSendVoid(cursor, Selector.GetHandle("push"));
                pushed = true;
            }
            catch (Exception e)
            {
                Logging.warn("[DIVIDER] mac cursor push threw: " + e.GetType().Name);
            }
        }

        public static void pop()
        {
            try
            {
                if (!pushed) return;
                pushed = false;
                IntPtr cls = Class.GetHandle("NSCursor");
                if (cls == IntPtr.Zero) return;
                msgSendVoid(cls, Selector.GetHandle("pop"));
            }
            catch (Exception e)
            {
                Logging.warn("[DIVIDER] mac cursor pop threw: " + e.GetType().Name);
            }
        }
    }
}
