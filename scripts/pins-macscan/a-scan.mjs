/* ==== Mac: Scan QR reads the code with a native camera view (packet P151).
 *   a1 hook      onLoad shows SMacQrScanner one time per page, in `#if MACCATALYST` and under MacScanFlags.NativeScan; the two handlers whole.
 *   a2 text      the scanned text goes to processQRResult and to no other place: onMacScan and the code delegate whole, finish whole; the
 *                page file without its Mac legs is the base file (SHA-256), so processQRResult is the base body.
 *                A code is trimmed, not empty and without the verb text, as in deliverScanResult of scan-shell.js, and none is read while App.isInForeground is false.
 *   a3 gone      macScanHost whole: null once the page closed (set first in OnBackButtonPressed), is covered, has a modal over it or the app
 *                lock is on its way; show() asks it before it shows anything, finish() before it answers.
 *   a4 lines     the page logs `[MACSCAN] ` + the scanner's word, which is "nocamera" or "denied", and an exception TYPE; the scanner logs nothing.
 *   a5 scanner   SMacQrScanner.cs: the permission question for video, QR codes only, the camera started only by MovedToWindow in a window and
 *                stopped out of it and at the end; never presented (no controller); no file, network, store, pasteboard or bridge call.
 *   a6 fence     flagMacNativeScan stands once, MacScanFlags is read only by Mac code, csh holds its tests.
 * LIMITS (source text): no Mac compiler and no Mac here: the binding names, the camera, the picture, UIKit's MovedToWindow when a modal covers the
 *   page, and that macOS gives the QR type are for the Mac build and the walk. Not seen: a call through a name built at run time.
 * The switch class is EXECUTED in scripts/csh/MacScanFlagsTests.cs. Deliberate breaks (#802): scripts/pins-macscan/breaks.mjs. */
import { norm, sha, count, failing, body, withoutMac, csTexts, switchFacts } from '../pins-macshare/kit.mjs';

const PAGE_F = 'Spixi/Pages/Scan/ScanPage.xaml.cs', SCAN_F = 'Spixi/Platforms/MacCatalyst/SMacQrScanner.cs';
const BASE_PAGE = 'f935b9e87bdc50fe96f20e4a63338ac7332ac8e947fb57715764f12cbb1d9b30';   // the base 1e55b66d, comments in, white space folded; re-based by clean4: comments in new words (no code token changed: token-equal); was 288745fdff0e…
const HOOK = '{ #if MACCATALYST if (MacScanFlags.NativeScan && !macScanAsked) { macScanAsked = true; Spixi.SMacQrScanner.show(macScanHost, onMacScan, why => IXICore.Meta.Logging.warn("[MACSCAN] " + why)); } #endif }';
const HOST = '{ bool front = !macClosed && Navigation.ModalStack.Count == 0 && System.Linq.Enumerable.LastOrDefault(Navigation.NavigationStack) == this && (Application.Current as global::Spixi.App)?.isAppLockActive != true; return front ? Handler?.PlatformView as UIKit.UIView : null; }';
const TEXT = '{ if (text == null) { OnBackButtonPressed(); return; } try { processQRResult(text); } catch (Exception ex) { IXICore.Meta.Logging.warn("Exception while processing a scan result: " + ex.GetType().Name); } }';
const SHOW = '{ AVCaptureDevice.RequestAccessForMediaType(AVAuthorizationMediaType.Video, granted => DispatchQueue.MainQueue.DispatchAsync(() => { bool up = false; try { UIView? parent = host(); if (parent == null) return; if (granted) up = new SMacQrScanner().attach(parent, host, done); } catch (Exception) { up = false; } if (!up) refused(granted ? "nocamera" : "denied"); })); }';
const FOUND = '{ if (!App.isInForeground) return; foreach (AVMetadataObject found in metadataObjects) { string text = ((found as AVMetadataMachineReadableCodeObject)?.StringValue ?? "").Trim(); if (text.Length > 0 && text.IndexOf("ixian:qrresult:", StringComparison.Ordinal) < 0) { finish(text); return; } } }';
const FINISH = '{ Action<string?>? done = onDone; if (done == null || host?.Invoke() == null) return; onDone = null; host = null; run(false); done(text); }';

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const raw = (f) => readFileSync(join(root, f), 'utf8');
  const row = (id, text, o) => { const bad = failing(o); ok(bad.length === 0, '★ macscan ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const P = stripCode(raw(PAGE_F)), S = stripCode(raw(SCAN_F)), texts = csTexts(h);
  const bodyN = (t, sig) => norm(body(t, sig));
  const mac = [];
  withoutMac(P, mac);
  const M = norm(mac.join('\n'));

  row('a1 hook', 'onLoad shows the native view one time per page, on the Mac, with the switch ON', {
    hook: bodyN(P, 'private void onLoad()') === HOOK,
    oneShow: texts.reduce((n, [, t]) => n + count(t, 'SMacQrScanner.show('), 0) === 1 && count(M, 'macScanAsked = ') === 2,
  });
  row('a2 text', 'the scanned text goes to processQRResult and to no other place; the page without its Mac legs is the base page', {
    handler: bodyN(P, 'private void onMacScan(string? text)') === TEXT,
    found: bodyN(S, 'public void DidOutputMetadataObjects(AVCaptureMetadataOutput captureOutput, AVMetadataObject[] metadataObjects, AVCaptureConnection connection)') === FOUND,
    finish: bodyN(S, 'void finish(string? text)') === FINISH,
    callers: count(S, 'StringValue') === 1 && count(S, /\bfinish\(/g) === 3 && count(S, 'close.TouchUpInside += (_, _) => finish(null);') === 1 && count(M, /\btext\b/g) === 3 && count(M, /\bonMacScan\b/g) === 2,
    base: sha(norm(withoutMac(raw(PAGE_F)))) === BASE_PAGE,
  });
  row('a3 gone', 'no view is shown and no text is taken when the page is closed, covered or about to be locked', {
    host: bodyN(P, 'private UIKit.UIView? macScanHost()') === HOST,
    closedFirst: bodyN(P, 'protected override bool OnBackButtonPressed()').startsWith('{ #if MACCATALYST macClosed = true; #endif popPageAsync();') && count(M, 'macClosed = ') === 2,
    show: bodyN(S, 'public static void show(Func<UIView?> host, Action<string?> done, Action<string> refused)') === SHOW,
  });
  row('a4 lines', 'fixed words only: [MACSCAN] nocamera or denied, and an exception type; the scanner logs nothing', {
    page: count(M, 'Logging.') === 2 && count(M, 'Logging.warn("[MACSCAN] " + why)') === 1,
    scanner: !/Logging|Console\.|Debug\.|Trace\.|NSLog/.test(S) && count(S, /\brefused\b/g) === 2,
  });
  const attach = bodyN(S, 'bool attach(UIView parent, Func<UIView?> host, Action<string?> done)');
  row('a5 scanner', 'SMacQrScanner.cs: QR codes only, the camera runs only in a window, a subview and no presented controller, no file, network, store or bridge call', {
    subview: count(S, 'public sealed class SMacQrScanner : UIView, IAVCaptureMetadataOutputObjectsDelegate') === 1 && !/Present|UIViewController|UIWindow\b/.test(S) && count(attach, 'parent.AddSubview(this); return true; }') === 1,
    qrOnly: count(S, 'output.MetadataObjectTypes = AVMetadataObjectType.QRCode;') === 1 && count(S, 'MetadataObjectTypes = ') === 1 && count(attach, 'if ((output.AvailableMetadataObjectTypes & AVMetadataObjectType.QRCode) == 0) return false;') === 1,
    window: bodyN(S, 'public override void MovedToWindow()') === '{ base.MovedToWindow(); run(Window != null && onDone != null); }',
    camera: count(S, 'StartRunning') === 1 && count(S, 'StopRunning') === 1 && count(S, /\brun\(/g) === 3 && norm(S).includes('void run(bool on) => queue.DispatchAsync(() => { try { if (on) session.StartRunning(); else session.StopRunning(); } catch (Exception) { } });'),
    nothingElse: !/\bFile\b|\bStream|Directory|NSFileManager|NSUrl|Http|Socket|Preferences|NSUserDefaults|SecureStorage|Pasteboard|Clipboard|WebView|sendUiCommand|executeUiCommand|PhotoOutput|MovieFile|VideoDataOutput|AudioInput|DllImport/.test(S) && count(S, 'ixian:') === 1,
  });
  row('a6 fence', 'flagMacNativeScan: one key, no reader of MacScanFlags outside Mac code, five tests in csh', {
    ...switchFacts(texts, 'MacScanFlags', 'flagMacNativeScan'),
    tests: count(stripCode(raw('scripts/csh/MacScanFlagsTests.cs')), '[TestMethod]') >= 5,
  });
}
