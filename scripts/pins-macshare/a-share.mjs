/* ==== Mac: a completed share does not end the app (packet P149), and the status word of a refused Keychain write.
 *   a1 handler   the ONE `CompletionWithItemsHandler` of the app stands in shareAndWait behind `if (!MacShareFlags.NoItemsHandler)`.
 *   a2 off       with the switch OFF each of the four sites is the base statement: shareAndWait with the test taken out and anchor()
 *                put back in line (SHA-256 of the base body), onSendLog without its Mac leg (SHA-256 of the base body), the two
 *                `ixian:share` branches without their Mac leg (the base text).
 *   a3 fence     the switch is read only in SpixiFlags.cs, under Platforms/MacCatalyst/ or in an `#if MACCATALYST` leg; its key stands once.
 *   a4 calls     the Mac leg of each site word for word; Send log's leg comes after the dev-mode test and C#'s own copy; shareText whole,
 *                presented by show(), called by the two address branches only, each with getPrimaryAddress().
 *   a5 word      addStatusWord word for word, with its closed list; its one caller is the Mac leg of the write's catch in
 *                WalletPassStore.cs, the other leg is the base return; no other `.Message` in that file.
 *   a6 harness   csh holds the tests of the switch class and of the status word.
 * LIMITS (source text): no Mac compiler and no Mac here, so a wrong binding name, what macOS gives back, and that the poll of show() ends
 *   the step without a handler are for the Mac build and the walk (docs/walk-macfix2.md). Not seen: a handler set by reflection or through
 *   a name built at run time; an `#if` whose condition is not exactly MACCATALYST counts as code of every platform.
 * The switch class and the status word are EXECUTED in scripts/csh/MacShareFlagsTests.cs and AddStatusWordTests.cs.
 * Deliberate breaks (#802): scripts/pins-macshare/breaks.mjs. */
import { norm, sha, count, failing, body, withoutMac, csTexts, switchFacts } from './kit.mjs';

const MAC_F = 'Spixi/Platforms/MacCatalyst/SFileOperations.cs', DEV_F = 'Spixi/Pages/Dev/DevPage.xaml.cs', STORE_F = 'Spixi/Meta/WalletPassStore.cs';
const RULES_F = 'Spixi/Utils/S16PassRules.cs', HOME_F = 'Spixi/Pages/Home/HomePage.xaml.cs', SET_F = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
/* SHA-256 of the base 1e55b66d, comments stripped, white space folded */
const BASE_WAIT = 'f0443a2716eccd7c5910006d142e1c3fccded0b9e9df2aba9dbe88c6bef3b7fb', BASE_SENDLOG = 'd7a27a21c707f7ef1f9ea4e6da4f8f851e0676fab4aa5a4a743c2a039bce932c';   // BASE_SENDLOG re-based (pushfreeze, P171): the zip of LogParts instead of the copy of one file, one at a time; the share calls are the base calls   /* re-based by revfix12 (P172) after `git diff 03c70198`: one log line of onSendLog holds a type */
const ADDR = 'IxianHandler.getWalletStorage().getPrimaryAddress().ToString()';
const BASE_SHARE = '{ Share.RequestAsync(new ShareTextRequest { Text = ' + ADDR + ', }); }';
const TEST = 'if (!SPIXI.MacShareFlags.NoItemsHandler) ';
/* the items are the caller's now; for one file they are the base statement, word for word */
const ITEMS = 'NSUrl url = NSUrl.FromFilename(filepath); NSObject[] items = SPIXI.MacSaveRules.isPhoto(name) ? new NSObject[] { url } : new NSObject[] { NSObject.FromObject(title), url };';
const ANCHOR = 'if (menu.PopoverPresentationController != null) { menu.PopoverPresentationController.SourceView = host.View; menu.PopoverPresentationController.SourceRect = new CoreGraphics.CGRect(host.View!.Bounds.X + host.View.Bounds.Width / 2, host.View.Bounds.Y + host.View.Bounds.Height / 2, 0, 0); }';
const SHARE_TEXT = '{ UIViewController host = topController(); var done = new TaskCompletionSource<string>(TaskCreationOptions.RunContinuationsAsynchronously); var menu = new UIActivityViewController(new NSObject[] { new NSString(text) }, null); anchor(menu, host); await show(host, menu, done, SPIXI.MacSaveRules.Cancelled); }';
const ADDR_LEG = 'if (MacShareFlags.NoItemsHandler) { _ = Spixi.SFileOperations.shareText(' + ADDR + '); return; }';
const LOG_LEG = 'if (MacShareFlags.NoItemsHandler) { await Spixi.SFileOperations.share(shareLogPath, "Spixi log"); return; }';
const WORDS = ['MissingEntitlement', 'AuthFailed', 'InteractionNotAllowed', 'InteractionRequired', 'NotAvailable', 'NoDefaultKeychain', 'UserCanceled', 'Param', 'Allocate', 'DuplicateItem', 'ItemNotFound'];

export default async function (h) {
  const { ok, root, stripCode, readFileSync, join } = h;
  const rd = (f) => stripCode(readFileSync(join(root, f), 'utf8'));
  const row = (id, text, o) => { const bad = failing(o); ok(bad.length === 0, '★ macshare ' + id + ' ' + text + ' — failing: ' + JSON.stringify(bad)); };
  const texts = csTexts(h);
  const sum = (s) => texts.reduce((n, [, t]) => n + count(t, s), 0);
  const MAC = rd(MAC_F), send = body(rd(DEV_F), 'private async void onSendLog()');
  const wait = norm(body(MAC, 'static Task<string> shareAndWait(UIViewController host, NSObject[] items)'));
  const shares = [HOME_F, SET_F].map((f) => body(rd(f), 'current_url.Equals("ixian:share", StringComparison.Ordinal)'));
  const legOf = (t) => { const mac = []; withoutMac(t, mac); return norm(mac.join(' ')); };

  row('a1 handler', 'the one CompletionWithItemsHandler of the app is set in shareAndWait only with MacShareFlags.NoItemsHandler OFF', {
    once: sum('CompletionWithItemsHandler') === 1,
    tested: count(wait, TEST + 'menu.CompletionWithItemsHandler = (type, completed, returned, error) => ') === 1,
  });
  row('a2 off', 'with the switch OFF each of the four share sites is its base statement', {
    wait: sha(wait.replace('var menu =', ITEMS + ' var menu =').replace(TEST, '').replace('anchor(menu, host);', ANCHOR)) === BASE_WAIT && norm(body(MAC, 'static void anchor(UIActivityViewController menu, UIViewController host)')) === '{ ' + ANCHOR + ' }'
      && count(norm(MAC), 'await shareAndWait(host, SPIXI.MacSaveRules.isPhoto(name) ? new NSObject[] { NSUrl.FromFilename(filepath) } : new NSObject[] { NSObject.FromObject(title), NSUrl.FromFilename(filepath) })') === 1,
    sendLog: sha(norm(withoutMac(send))) === BASE_SENDLOG,
    home: norm(withoutMac(shares[0])) === BASE_SHARE,
    settings: norm(withoutMac(shares[1])) === BASE_SHARE,
  });
  row('a3 fence', 'flagMacShareNoItems: one key, and no reader of MacShareFlags outside Mac code', switchFacts(texts, 'MacShareFlags', 'flagMacShareNoItems'));
  row('a4 calls', 'the Mac leg of each site word for word; Send log after the dev-mode test and the copy; shareText whole, two callers', {
    sendLog: legOf(send) === LOG_LEG,
    sendLogOrder: send.indexOf('devLogExportAllowed(') > 0 && send.indexOf('devLogExportAllowed(') < send.indexOf('LogParts.zip(Config.spixiUserFolder,')
      && send.indexOf('LogParts.zip(Config.spixiUserFolder,') < send.indexOf('SFileOperations.share('),
    home: legOf(shares[0]) === ADDR_LEG,
    settings: legOf(shares[1]) === ADDR_LEG,
    shareText: norm(body(MAC, 'public static Task shareText(string text) => Microsoft.Maui.ApplicationModel.MainThread.InvokeOnMainThreadAsync(async () =>')) === SHARE_TEXT,
    callers: sum('SFileOperations.shareText(') === 2 && sum(/\bshareText\s*\(/g) === 3,
  });
  const ST = rd(STORE_F), RU = rd(RULES_F), setBody = norm(body(ST, 'public bool secureSet(string value, out string? failWord)'));
  row('a5 word', 'the Keychain status word: a closed list, one Mac caller in the catch of the write, the base line on every other platform', {
    list: count(norm(RU), 'private static readonly string[] AddStatusWords = { ' + WORDS.map((w) => '"' + w + '"').join(', ') + ' };') === 1,
    rule: norm(body(RU, 'public static string? addStatusWord(string? message)')) === '{ return Array.Find(AddStatusWords, w => message == "Error adding record: " + w); }',
    oneCaller: sum(/\baddStatusWord\b/g) === 2 && sum(/\bAddStatusWords\b/g) === 2,
    inCatch: count(setBody, 'catch (Exception ex) { #if MACCATALYST return S16PassRules.addStatusWord(ex.Message) ?? ex.GetType().Name; #else return ex.GetType().Name; #endif }') === 1,
    oneMessage: count(ST, '.Message') === 1 && !/ex\.ToString|\+ ex\b(?!\.)/.test(ST),
  });
  const tests = (f) => count(stripCode(readFileSync(join(root, 'scripts/csh/' + f), 'utf8')), '[TestMethod]');
  row('a6 harness', 'csh runs the tests of the switch class and of the status word', { flags: tests('MacShareFlagsTests.cs') >= 5, word: tests('AddStatusWordTests.cs') >= 3 });
}
