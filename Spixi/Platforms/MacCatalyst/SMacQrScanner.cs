using AVFoundation;
using CoreFoundation;
using Foundation;
using System;
using UIKit;

namespace Spixi
{
    /* Scan QR on the Mac: WebKit for Mac Catalyst has no media capture (navigator.mediaDevices does not exist), so this view
     * reads the code. It is a subview of the scan page's own view, over its WebView, and not a presented controller: UIKit
     * refuses a second presentation from a controller that already presents one, and the app lock and a ring are presented
     * that way over this page. The camera runs only while the view is in a window. */
    public sealed class SMacQrScanner : UIView, IAVCaptureMetadataOutputObjectsDelegate
    {
        readonly AVCaptureSession session = new AVCaptureSession();
        readonly DispatchQueue queue = new DispatchQueue("spixi.mac.scan");   // start and stop block their thread
        AVCaptureVideoPreviewLayer? preview;
        Func<UIView?>? host;
        Action<string?>? onDone;      // the text, or null = the close button; null here = answered

        /** Asks for the camera, then covers the host with the camera picture. host gives the page's view, or null when the page
         *  is not the one the user sees: then nothing is shown and no code is taken. refused gets "denied" or "nocamera". All
         *  callbacks run on the main thread. */
        public static void show(Func<UIView?> host, Action<string?> done, Action<string> refused)
        {
            AVCaptureDevice.RequestAccessForMediaType(AVAuthorizationMediaType.Video, granted =>
                DispatchQueue.MainQueue.DispatchAsync(() =>
                {
                    bool up = false;
                    try
                    {
                        UIView? parent = host();
                        if (parent == null) return;
                        if (granted) up = new SMacQrScanner().attach(parent, host, done);
                    }
                    catch (Exception)
                    {
                        up = false;
                    }
                    if (!up) refused(granted ? "nocamera" : "denied");
                }));
        }

        bool attach(UIView parent, Func<UIView?> host, Action<string?> done)
        {
            AVCaptureDevice? device = AVCaptureDevice.GetDefaultDevice(AVMediaTypes.Video);
            AVCaptureDeviceInput? input = device == null ? null : AVCaptureDeviceInput.FromDevice(device);
            var output = new AVCaptureMetadataOutput();
            if (input == null || !session.CanAddInput(input) || !session.CanAddOutput(output)) return false;
            session.AddInput(input);
            session.AddOutput(output);   // the types are known only after the output is in the session
            if ((output.AvailableMetadataObjectTypes & AVMetadataObjectType.QRCode) == 0) return false;
            output.SetDelegate(this, DispatchQueue.MainQueue);
            output.MetadataObjectTypes = AVMetadataObjectType.QRCode;

            BackgroundColor = UIColor.Black;
            AccessibilityViewIsModal = true;
            Frame = parent.Bounds;
            AutoresizingMask = UIViewAutoresizing.FlexibleWidth | UIViewAutoresizing.FlexibleHeight;
            preview = AVCaptureVideoPreviewLayer.FromSession(session);
            preview.VideoGravity = AVLayerVideoGravity.ResizeAspect;
            Layer.AddSublayer(preview);
            UIButton close = UIButton.FromType(UIButtonType.Close);
            close.TranslatesAutoresizingMaskIntoConstraints = false;
            close.TouchUpInside += (_, _) => finish(null);
            AddSubview(close);
            close.TopAnchor.ConstraintEqualTo(SafeAreaLayoutGuide.TopAnchor, 16).Active = true;
            close.LeadingAnchor.ConstraintEqualTo(SafeAreaLayoutGuide.LeadingAnchor, 16).Active = true;

            this.host = host;
            onDone = done;
            parent.AddSubview(this);
            return true;
        }

        public override void LayoutSubviews()
        {
            base.LayoutSubviews();
            if (preview != null) preview.Frame = Bounds;
        }

        /** In a window = the camera runs; out of it (the page is gone, or a full-screen modal covers it) = it stops. */
        public override void MovedToWindow()
        {
            base.MovedToWindow();
            run(Window != null && onDone != null);
        }

        [Export("captureOutput:didOutputMetadataObjects:fromConnection:")]
        public void DidOutputMetadataObjects(AVCaptureMetadataOutput captureOutput, AVMetadataObject[] metadataObjects, AVCaptureConnection connection)
        {
            if (!App.isInForeground) return;   // the app lock comes only at the return (App.OnResume); no code acts before it
            foreach (AVMetadataObject found in metadataObjects)
            {
                // the gate of the page (deliverScanResult in scan-shell.js): trimmed, not empty, without the text of the verb
                string text = ((found as AVMetadataMachineReadableCodeObject)?.StringValue ?? "").Trim();
                if (text.Length > 0 && text.IndexOf("ixian:qrresult:", StringComparison.Ordinal) < 0)
                {
                    finish(text);
                    return;
                }
            }
        }

        /** Once, and only while the page is the one the user sees: under the app lock or a ring neither a code nor the close
         *  button acts, and the next code after it does. */
        void finish(string? text)
        {
            Action<string?>? done = onDone;
            if (done == null || host?.Invoke() == null) return;
            onDone = null;
            host = null;
            run(false);
            done(text);   // the page pops and takes this view with it
        }

        void run(bool on) => queue.DispatchAsync(() =>
        {
            try { if (on) session.StartRunning(); else session.StopRunning(); }
            catch (Exception) { }   // a black picture; the close button acts
        });
    }
}
