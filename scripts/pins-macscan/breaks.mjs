/* The deliberate breaks of a-scan and of its C# tests. BY HAND: node scripts/pins-macscan/breaks.mjs [<id> ...] [--dry]  (pins-macshare/break-kit.mjs) */
import { runBreaks } from '../pins-macshare/break-kit.mjs';

const PAGE = 'Spixi/Pages/Scan/ScanPage.xaml.cs', SCAN = 'Spixi/Platforms/MacCatalyst/SMacQrScanner.cs', FLAGS = 'Spixi/Utils/SpixiFlags.cs';
const P = (id, file, why, find, replace, red) => ({ id, file, why, find, replace, red });
const C = (id, why, find, replace, red) => ({ id, kind: 'csh', file: FLAGS, why, find, replace, red });

runBreaks('pins-macscan/a-scan', 'macscan', [
  P('h1', PAGE, 'the hook without its switch', 'if (MacScanFlags.NativeScan && !macScanAsked)', 'if (!macScanAsked)', { a1: ['hook'] }),
  P('h2', PAGE, 'the hook on the iPhone too', '#if MACCATALYST\n        if (MacScanFlags', '#if IOS || MACCATALYST\n        if (MacScanFlags', { a1: ['hook', 'oneShow'], a2: ['base', 'callers'], a4: ['page'], a6: ['onlyMacReads'] }),
  P('t1', PAGE, 'the text in the log', 'processQRResult(text);\n        }', 'processQRResult(text);\n            IXICore.Meta.Logging.info(text);\n        }', { a2: ['callers', 'handler'], a4: ['page'] }),
  P('t2', PAGE, 'the text goes to the page as a push', 'processQRResult(text);\n        }', 'Utils.sendUiCommand(this, "setScan", text);\n        }', { a2: ['handler'] }),
  P('t3', PAGE, 'the base path changes', 'allowScanning = false;', 'allowScanning = true;', { a2: ['base'] }),
  P('g1', PAGE, 'no look at the app lock', '\n            && (Application.Current as global::Spixi.App)?.isAppLockActive != true', '', { a3: ['host'] }),
  P('g2', PAGE, 'the page closes but the field stays', 'macClosed = true;', '', { a3: ['closedFirst'] }),
  P('g3', SCAN, 'a code is taken after the page is gone', 'if (done == null || host?.Invoke() == null) return;', 'if (done == null) return;', { a2: ['finish'] }),
  P('g4', SCAN, 'the view shows on a page that is gone', 'if (parent == null) return;', 'parent ??= UIApplication.SharedApplication.KeyWindow!;', { a3: ['show'] }),
  P('g5', SCAN, 'a code is read while the app is away', 'if (!App.isInForeground) return;', '', { a2: ['found'] }),
  P('g6', PAGE, 'an #elif leg of another platform', '#if MACCATALYST\n        macClosed = true;\n#endif', '#if MACCATALYST\n        macClosed = true;\n#elif IOS\n        allowScanning = false;\n#endif', { a2: ['base'], a3: ['closedFirst'] }),
  P('t4', SCAN, 'the text is not trimmed', '?? "").Trim();', '?? "");', { a2: ['found'] }),
  P('l1', SCAN, 'the scanner logs', 'finish(text);\n                    return;', 'IXICore.Meta.Logging.info("scan");\n                    finish(text);\n                    return;', { a2: ['found'], a4: ['scanner'] }),
  P('l2', SCAN, 'another word', 'granted ? "nocamera" : "denied"', 'granted ? "nocamera" : parentName', { a3: ['show'] }),
  P('s1', SCAN, 'more code types', 'output.MetadataObjectTypes = AVMetadataObjectType.QRCode;', 'output.MetadataObjectTypes = output.AvailableMetadataObjectTypes;', { a5: ['qrOnly'] }),
  P('s2', SCAN, 'the camera runs on out of the window', 'run(Window != null && onDone != null);', 'run(onDone != null);', { a5: ['window'] }),
  P('s3', SCAN, 'the camera stays on after the code', 'host = null;\n            run(false);', 'host = null;', { a2: ['finish'], a5: ['camera'] }),
  P('s4', SCAN, 'a picture goes to a file', 'Frame = parent.Bounds;', 'Frame = parent.Bounds;\n            System.IO.File.WriteAllText("a", "b");', { a5: ['nothingElse'] }),
  P('s5', SCAN, 'a presented controller', 'parent.AddSubview(this);', 'parent.Window!.RootViewController!.PresentViewController(new UIViewController { View = this }, true, null);', { a5: ['subview'] }),
  C('k1', 'absent = OFF', 'Preferences.Default.Get(NativeScanKey, 1)', 'Preferences.Default.Get(NativeScanKey, 0)', ['msc_absent_is_on', 'msc_stored_zero_acts_only_in_dev_mode']),
  C('k2', 'the key of the other switch', '"flagMacNativeScan"', '"flagMacShareNoItems"', ['msc_key_and_line', 'msc_stored_zero_acts_only_in_dev_mode']),
  C('k3', 'another line', '[FLAGS] macscan native=', '[FLAGS] macscan on=', ['msc_key_and_line', 'msc_read_lazily_one_line_per_process']),
]);
