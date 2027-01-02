using Android.Views;
using IXICore.Meta;
using System;
using System.Diagnostics;

namespace Spixi
{
    /* What lies under a chat that opens (the list, or the chat before it) stays on the screen until the WebView of the new chat has drawn (Android).
     * The content of such a page is ready, but the native view shows one to three empty frames before the first picture of the WebView.
     * THE OLDER WAY OF THE HOLD: it runs only with the stored mode S11ChatRules.FlashCandidateOff. The usual way is S11PaintHold.
     * This class only times the hold: SpixiContentPage.holdStageUntilDrawn makes the backgrounds clear, so that what lies under them stays visible,
     * and sets them back when the hold ends.
     * The sign is WebView.PostVisualStateCallback: the content of the moment of the call is in the next draw. One frame after it the hold ends. A
     * limit of time ends it in any case, so that a chat never stays without input. */
    internal sealed class PresentHold
    {
        private readonly Action onEnd;
        private readonly long t0 = Stopwatch.GetTimestamp();
        private bool ended = false;
        private bool vscSeen = false;
        private readonly int capMs;

        private PresentHold(Action onEnd, int capMs)
        {
            this.onEnd = onEnd;
            this.capMs = capMs;
        }

        /** Main thread. Starts the frame callbacks, asks for the callback and sets the limit. With no WebView it ends at once. */
        public static void start(Android.Webkit.WebView? webView, int capMs, Action onEnd)
        {
            PresentHold h = new PresentHold(onEnd, capMs);
            if (webView == null)
            {
                h.end();
                return;
            }
            Choreographer.Instance?.PostFrameCallback(new FrameCb(h.onFrame));
            try
            {
                webView.PostVisualStateCallback(1, new Vsc(h.onVisualState));
            }
            catch (Exception)
            {
                h.end();
                return;
            }
            webView.PostDelayed(() => h.end(), capMs);
        }

        private void onFrame(long frameTimeNanos)
        {
            if (ended)
            {
                return;
            }
            if (vscSeen)
            {
                end();   // the frame after the callback: the WebView's content is on glass
                return;
            }
            if ((Stopwatch.GetTimestamp() - t0) * 1000 / Stopwatch.Frequency >= capMs)
            {
                end();   // the loop looks at the limit itself too, not only through PostDelayed
                return;
            }
            Choreographer.Instance?.PostFrameCallback(new FrameCb(onFrame));
        }

        private void onVisualState()
        {
            vscSeen = true;   // the next frame ends the hold
        }

        private void end()
        {
            if (ended)
            {
                return;
            }
            ended = true;
            try
            {
                onEnd();
            }
            catch (Exception ex)
            {
                Logging.warn("PresentHold end failed: " + ex.GetType().Name);
            }
        }

        private sealed class FrameCb : Java.Lang.Object, Choreographer.IFrameCallback
        {
            private readonly Action<long> a;
            public FrameCb(Action<long> a) { this.a = a; }
            public void DoFrame(long frameTimeNanos) { a(frameTimeNanos); }
        }

        private sealed class Vsc : Android.Webkit.WebView.VisualStateCallback
        {
            private readonly Action a;
            public Vsc(Action a) { this.a = a; }
            public override void OnComplete(long requestId) { a(); }
        }
    }
}
