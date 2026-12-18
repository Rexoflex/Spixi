# P151 · MAC: SCAN QR WITH A NATIVE CAMERA VIEW (batch macfix2, item 3)

| Risk | Wallet / keys | Bridge change | Switch | Read |
|---|---|---|---|---|
| MEDIUM (new native code that takes camera input from a stranger's QR code; the text then takes the path of before) | none | none (no verb, no push, no JS) | `MacScanFlags.NativeScan` (`flagMacNativeScan`, absent = ON; a stored 0 acts only in dev mode); OFF = the page's own path, which has no camera on the Mac | 6 min |

**Look here first:** `Spixi/Platforms/MacCatalyst/SMacQrScanner.cs` (123 lines, whole) and the Mac legs of
`Spixi/Pages/Scan/ScanPage.xaml.cs` (`onLoad`, `macScanHost`, `onMacScan`, `OnBackButtonPressed`). Mac Catalyst only.

## What and why
WebKit for Mac Catalyst is built without media capture: `navigator.mediaDevices` does not exist, so the scan page cannot get a camera
and no entitlement repairs it. With the switch on, the page's `ixian:onload` shows a native view: the permission question of macOS, black,
the camera picture, a close button. The first QR text (trimmed, not empty, without the text of the verb: the gate of the page,
`deliverScanResult`) goes to `ScanPage.processQRResult`, as the text of `ixian:qrresult:` does today; the checks of the four callers are
unchanged.

**A view, not a presented screen.** The scanner is a subview of the scan page's own view. MAUI presents the app lock and a ring from the
root controller; UIKit refuses a second presentation from a controller that already presents one, so a presented scanner could have kept
the lock page away. As a subview it lies under both, and it goes with the page.

## Threat → rule → proof
| What could go wrong | What stops it | Proof |
|---|---|---|
| A scanned text reaches another place | `finish()` gives it to one callback, which calls only `processQRResult`; no file, network, store, pasteboard or bridge call in the scanner | pins `macscan` a2, a5 |
| A code is taken after the page closed, under the app lock or under a ring | `macScanHost()` is null then; `show()` asks it before it shows, `finish()` before it answers (the close button too) | pin `macscan` a3; walk C2-6 |
| A code is taken while Spixi is hidden or in the background (the lock comes only at the return, `App.OnResume`) | no code is read while `App.isInForeground` is false (from `OnSleep` to `OnResume`; a window that only lost the focus gets no lock, and a code acts) | pin `macscan` a2; walk C2-6 |
| The camera stays on | it runs only while the view is in a window; a code, Close, the pop of the page and a full-screen modal stop it | pin `macscan` a5; walk C2-2, C2-3, C2-6 |
| Refused access or no camera | nothing is shown, one line `[MACSCAN] denied` or `[MACSCAN] nocamera`, the page's card stays | pins `macscan` a3, a4; walk C2-4 |
| The text in the log | fixed words and one exception type only; the scanner logs nothing | pin `macscan` a4 |
| Another platform changes | the page without its Mac legs is the base file | pin `macscan` a2 |

Known: the view lies over the privacy shield and the staging lock page, which are children of the page's grid: for that moment the screen
shows the camera picture (nothing else of the app); no code acts, and the close button does not act once the lock is on its way · the gate
of the text differs from the page's `trim()` at the ends for two characters (U+FEFF stays, U+0085 goes) · while Spixi is hidden or in the
background with Scan QR open, the camera can stay on until the page closes or the lock covers it (not run; C2-6 asks for the light) · if
a ring or the lock is up when the permission is answered, nothing shows: open Scan QR again · a Mac with no camera shows the card "Camera access is off" (ruling 2551 (2)). A store build will need
`com.apple.security.device.camera` in the sandbox (not this batch).
Pins: `pins-macscan/a-scan` (source text, limits first) · csh `MacScanFlagsTests`. ⚠ C# UNCOMPILED (Mac). Walk: C2-1 to C2-6.
