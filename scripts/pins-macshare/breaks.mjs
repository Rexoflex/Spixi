/* The deliberate breaks of a-share and of its C# tests. BY HAND: node scripts/pins-macshare/breaks.mjs [<id> ...] [--dry]  (break-kit.mjs) */
import { runBreaks } from './break-kit.mjs';

const MAC = 'Spixi/Platforms/MacCatalyst/SFileOperations.cs', DEV = 'Spixi/Pages/Dev/DevPage.xaml.cs', HOME = 'Spixi/Pages/Home/HomePage.xaml.cs', SET = 'Spixi/Pages/Settings/SettingsPage.xaml.cs';
const STORE = 'Spixi/Meta/WalletPassStore.cs', RULES = 'Spixi/Utils/S16PassRules.cs', FLAGS = 'Spixi/Utils/SpixiFlags.cs';
const LEG = '#if MACCATALYST\n                if (MacShareFlags.NoItemsHandler) {', LOG = '#if MACCATALYST\n                if (MacShareFlags.NoItemsHandler)\n';
const P = (id, file, why, find, replace, red) => ({ id, file, why, find, replace, red });
const C = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const CLS = 'public const string NoItemsHandlerKey = "flagMacShareNoItems";';

runBreaks('pins-macshare/a-share', 'macshare', [
  P('h1', MAC, 'the handler is set in each case', 'if (!SPIXI.MacShareFlags.NoItemsHandler)\n', '', { a1: ['tested'] }),
  P('h2', MAC, 'the test is turned round', 'if (!SPIXI.MacShareFlags.NoItemsHandler)', 'if (SPIXI.MacShareFlags.NoItemsHandler)', { a1: ['tested'], a2: ['wait'] }),
  P('h3', MAC, 'a handler on the text menu', 'anchor(menu, host);\n            return show(host, menu, done, SPIXI.MacSaveRules.Cancelled);', 'menu.CompletionWithItemsHandler = (a, b, c, d) => { };\n            anchor(menu, host);\n            return show(host, menu, done, SPIXI.MacSaveRules.Cancelled);', { a1: ['once'], a4: ['shareText'] }),
  P('o1', MAC, 'the photo no longer goes alone', 'new NSObject[] { url } : new NSObject[] { NSObject.FromObject(title), url }', 'new NSObject[] { NSObject.FromObject(title), url } : new NSObject[] { url }', { a2: ['wait'] }),
  P('o2', MAC, 'the menu loses its anchor', 'menu.PopoverPresentationController.SourceView = host.View;', '', { a2: ['wait'] }),
  P('o3', DEV, 'another title on the old path', 'Title = "Spixi log",', 'Title = "Log",', { a2: ['sendLog'] }),
  P('o4', HOME, 'the old call is gone', 'Share.RequestAsync(new ShareTextRequest { Text = IxianHandler.getWalletStorage().getPrimaryAddress().ToString(), });', '', { a2: ['home'] }),
  P('o5', SET, 'another text on the old path', 'Share.RequestAsync(new ShareTextRequest { Text = IxianHandler.getWalletStorage().getPrimaryAddress().ToString(), });', 'Share.RequestAsync(new ShareTextRequest { Text = current_url, });', { a2: ['settings'] }),
  P('f1', HOME, 'the Mac leg reaches the iPhone', LEG, LEG.replace('#if MACCATALYST', '#if IOS || MACCATALYST'), { a2: ['home'], a3: ['onlyMacReads'], a4: ['home'] }),
  P('f2', DEV, 'the Mac leg is unfenced', LOG, LOG.replace('#if MACCATALYST', '#if !ANDROID'), { a2: ['sendLog'], a3: ['onlyMacReads'], a4: ['sendLog'] }),
  P('f3', FLAGS, 'the key of another switch', CLS, CLS.replace('flagMacShareNoItems', 'flagMacSaveToFolder'), { a3: ['keyOnce'] }),
  P('c1', DEV, 'the log leaves before the dev-mode test', '                if (!S15SecRules.devLogExportAllowed(', '                await Spixi.SFileOperations.share("a", "b");\n                if (!S15SecRules.devLogExportAllowed(', { a2: ['sendLog'], a4: ['sendLogOrder'] }),
  P('c2', SET, 'the Mac leg shares a text of the page', 'shareText(IxianHandler.getWalletStorage().getPrimaryAddress().ToString())', 'shareText(current_url)', { a4: ['settings'] }),
  P('c3', MAC, 'the text menu past show()', 'return show(host, menu, done, SPIXI.MacSaveRules.Cancelled);', 'host.PresentViewController(menu, true, null);\n            return done.Task;', { a4: ['shareText'] }),
  P('w1', STORE, 'the message text in the log', 'S16PassRules.addStatusWord(ex.Message) ?? ex.GetType().Name', 'ex.Message', { a5: ['inCatch', 'oneCaller'] }),
  P('w2', STORE, 'the word on every platform', '#if MACCATALYST\n                        return S16PassRules.addStatusWord', '#if IOS || MACCATALYST\n                        return S16PassRules.addStatusWord', { a5: ['inCatch'] }),
  P('w3', RULES, 'a prefix test lets a suffix through', 'message == "Error adding record: " + w', 'message != null && message.StartsWith("Error adding record: " + w, StringComparison.Ordinal)', { a5: ['rule'] }),
  P('w4', RULES, 'one more name', '"DuplicateItem", "ItemNotFound" };', '"DuplicateItem", "ItemNotFound", "VerifyFailed" };', { a5: ['list'] }),
  C('k1', RULES, 'a prefix test lets a suffix through', 'message == "Error adding record: " + w', 'message != null && message.StartsWith("Error adding record: " + w, StringComparison.Ordinal)', ['asw_another_shape_gives_null']),
  C('k2', RULES, 'the text itself comes back', 'return Array.Find(AddStatusWords, w => message == "Error adding record: " + w);', 'return message;', ['asw_each_name_of_the_list', 'asw_a_name_outside_the_list_gives_null', 'asw_another_shape_gives_null']),
  C('k3', RULES, 'a name is missing', '"MissingEntitlement", "AuthFailed"', '"AuthFailed"', ['asw_each_name_of_the_list']),
  C('k4', FLAGS, 'absent = OFF', 'Preferences.Default.Get(NoItemsHandlerKey, 1)', 'Preferences.Default.Get(NoItemsHandlerKey, 0)', ['msh_absent_is_on', 'msh_stored_zero_acts_only_in_dev_mode']),
  C('k5', FLAGS, 'a 0 acts without dev mode', 'S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(NoItemsHandlerKey, 1))', '(Preferences.Default.Get(NoItemsHandlerKey, 1) != 0)', ['msh_stored_zero_acts_only_in_dev_mode']),
  C('k6', FLAGS, 'another line', '[FLAGS] macshare noitems=', '[FLAGS] macshare items=', ['msh_key_and_line', 'msh_read_lazily_one_line_per_process']),
]);
