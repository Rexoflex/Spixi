/* ==== winstore · A — the Windows page store: one folder for every WebView, set up once, before the first WebView (source pin, packet P132; contract § 4).
 * Why: on Windows every WebView of the app shares ONE WebView2 data store. With the switch WinStoreFlags.WinStoreFolder ON the store is a folder
 * per account under local app data (named by an id file in the data folder), given to WebView2 by the process variable WEBVIEW2_USER_DATA_FOLDER
 * (Platforms/Windows/WebViewStoreFolder.cs). The variable is inherited by every program the app starts, so each launch removes it around the
 * call or is proven not to pass it; the page store must never be reached by a path that a page could name. The keys hold that chain:
 *   w1 order           WindowsWebViewHandler.CreatePlatformView is exactly `WebViewStoreFolder.ensure(); return base.CreatePlatformView();`
 *                      (the variable is set before the first environment of any WebView is made)
 *   w2 last-step       in setUp `Directory.CreateDirectory(folder);` comes before `guard.own(folder);`; `guard.own(` is in the file ONCE;
 *                      setUp's catch removes the variable (a throw before the last step sets nothing)
 *   w3 off-sets-nothing ensure() reads `bool on = WinStoreFlags.WinStoreFolder;` and logs `on ? setUp() : WebViewStoreRules.lineOld` (OFF:
 *                      no setUp, nothing set); OFF with a variable that is not ours leaves the store in use unknown (`inUse` null: the
 *                      wipe deletes nothing); `setUp(` is named twice (the declaration and that one call); `SetEnvironmentVariable` is
 *                      named twice in ALL the C# under Spixi/Platforms/Windows/ (the guard's lambda and setUp's catch)
 *   w4 id-path         the id file is `Path.Combine(Config.spixiUserFolder, WebViewStoreRules.IdFileName)`; every call of
 *                      `WebViewStoreRules.folder(` takes `localAppData, readIdFile() ?? writeNewId()` or `localAppData, readIdFile()`;
 *                      readIdFile opens the file ONCE (a FileStream), reads at most IdMaxBytes, passes the text through readId and catches
 *                      only FileNotFound / DirectoryNotFound (every other failure fails the set-up closed and never replaces a good id)
 *   w5 launch          every `Process.Start(` of the C# under Spixi/Platforms/Windows/ stands inside the argument of
 *                      `WebViewStoreFolder.launch(` (today: SFileOperations.open only), and launch delegates to `guard.launch(start)`
 *   w6 cancel          the handler subscribes `core.LaunchingExternalUriScheme` once, only under `if (WebViewStoreFolder.owned)` after an
 *                      unconditional `-=`, and its handler body is exactly `args.Cancel = true`
 *   w7 wipe            SettingsPage.xaml.cs holds ONE `WebViewStoreWipe.run();`, on the line of `IxianHandler.balances.Clear();` inside
 *                      wipeEverything, after the wallet's delete (step 4); WebViewStoreWipe.run calls only `WebViewStoreFolder.wipeOtherStores()` inside `#if WINDOWS`; the
 *                      ONE `Directory.Delete(` of WebViewStoreFolder.cs takes `path` from the ONE `foreach (string path in
 *                      WebViewStoreRules.wipeTargets(` loop
 *   w8 harness         scripts/csh/WebViewStoreTests.cs holds the test methods of the rules (isId, readId, folder, isInside, wipeTargets,
 *                      the guard, the switch, the constants) and scripts/csh/csh.csproj compiles the REAL WebViewStoreRules.cs
 *   w9 switch          WinStoreFlags: the key "flagWinStoreFolder", `Get(WinStoreFolderKey, 1)` (absent = ON), S16PassRules.effectiveFlag with
 *                      the devMode read, a throwing store gives 1, the line `"[FLAGS] winstore folder="`
 *   w10 off-is-old     lineOld is `"[WVSTORE] folder=old"`, lineNew `"[WVSTORE] folder=new"`, failedLine holds the exception TYPE only (no
 *                      `.Message`), and no Logging call of WebViewStoreFolder.cs takes a variable that holds a path or the id (only the
 *                      constants, setUp()'s return and `"wipe: page store threw: " + ex.GetType().Name`, twice: a delete, the whole wipe)
 * LIMITS — read first (#1735). A SOURCE pin over the text of the C# files named above with comments removed (the smoke's stripCode) and
 * whitespace collapsed (w7 reads the line of SettingsPage.xaml.cs before collapsing). It does not compile or run Windows code (Damir's build
 * does; the csh rows run only the pure rules and the guard over a fake environment); it does not see a call written another way (an alias,
 * reflection, a helper, `this.` in front, a `using static`, a `#if` trick, a `\u` escape, a method group), a second `Process.Start` hidden
 * behind a helper, a launch route that is not a `Process.Start` (the WinRT launch of Utils.openExternal stays open for the walk: this
 * pin does not look at it), or a WebView created by another handler. The behaviour of the rules (the id, the folder, the wipe targets, the
 * guard around a launch, the switch read) is csh's (scripts/csh/WebViewStoreTests.cs; node scripts/run-csh.mjs); what Windows does at run time
 * (that every WebView reads the variable, that a started program inherits none, that "Delete all data" removes the other store) is the walk's
 * (docs/walk-winstore.md).
 * DELIBERATE BREAKS (#802): the BREAKS table below — one mutation per key on an in-memory copy of the texts; each must turn EXACTLY its own key
 * red (a permanent self-test, one `ok` per break). */

const HANDLER_F = 'Spixi/Platforms/Windows/WindowsWebViewHandler.cs', FOLDER_F = 'Spixi/Platforms/Windows/WebViewStoreFolder.cs',
  SFO_F = 'Spixi/Platforms/Windows/SFileOperations.cs', RULES_F = 'Spixi/Utils/WebViewStoreRules.cs', SETTINGS_F = 'Spixi/Pages/Settings/SettingsPage.xaml.cs',
  FLAGS_F = 'Spixi/Utils/SpixiFlags.cs', TESTS_F = 'scripts/csh/WebViewStoreTests.cs', CSPROJ_F = 'scripts/csh/csh.csproj', WIN_DIR = 'Spixi/Platforms/Windows';
const norm = (x) => x.replace(/\s+/g, ' ').trim();
const count = (t, s) => t.split(s).length - 1;

/* the index just after the string literal that opens at i (code[i] is a quote); a line end ends it */
const skipStr = (code, i) => { i++; while (i < code.length && code[i] !== '"' && code[i] !== '\n') { if (code[i] === '\\') i++; i++; } return i + 1; };

/* the brace-matched block after the ONE occurrence of `sig` in `code` (comments removed; strings skipped); '' when sig is not there once */
const body = (code, sig) => {
  if (count(code, sig) !== 1) return '';
  let i = code.indexOf(sig) + sig.length, depth = 0, open = -1;
  while (i < code.length) {
    const c = code[i];
    if (c === '"') { i = skipStr(code, i); continue; }
    if (c === ';' && open < 0) return '';
    if (c === '{') { if (depth === 0) open = i; depth++; }
    else if (c === '}' && --depth === 0) return code.slice(open, i + 1);
    i++;
  }
  return '';
};

/* every call of `sig` (which ends with its open parenthesis): [{ at, end, args }] — the paren-matched argument text (strings skipped) and the index just after the closing paren */
const calls = (code, sig) => {
  const out = [];
  for (let at = code.indexOf(sig); at >= 0; at = code.indexOf(sig, at + 1)) {
    let i = at + sig.length, depth = 1;
    while (i < code.length && depth > 0) {
      const c = code[i];
      if (c === '"') { i = skipStr(code, i); continue; }
      if (c === '(') depth++; else if (c === ')') depth--;
      i++;
    }
    out.push({ at, end: i, args: depth === 0 ? code.slice(at + sig.length, i - 1).trim() : null });
  }
  return out;
};

const TEST_NAMES = ['is_id_exactly_32_lower_hex', 'read_id_trims_and_refuses_junk', 'folder_only_for_an_id', 'is_inside_strict_child_only',
  'wipe_targets_nothing_without_in_use', 'wipe_targets_never_the_one_in_use', 'wipe_targets_deletes_the_other_store', 'wipe_targets_refuses_a_new_folder_outside_root',
  'wipe_targets_refuses_an_old_folder_that_is_not_the_old_store', 'guard_own_sets', 'guard_launch_removes_during_start_and_restores', 'guard_launch_restores_after_a_throw',
  'guard_launch_not_owned_touches_nothing', 'guard_launch_another_value_touches_nothing', 'guard_nested_launch_leaves_it_removed', 'guard_reassert_wins_during_a_launch',
  'win_store_flag_read_rules', 'win_store_flag_throwing_store_is_on', 'win_store_flag_line_and_lazy_read', 'constants', 'new_id_takes_16_bytes',
  'root_and_old_store_need_a_rooted_folder', 'guard_reassert_not_owned_keeps_a_user_value', 'is_id_refuses_a_trailing_newline', 'guard_own_owns_nothing_when_the_set_throws'];

/** the keys that hold for these texts: t = { win: [{ rel, code }] (every .cs under Spixi/Platforms/Windows, comments removed, whitespace collapsed),
 *  rules, flags, tests, csproj (comments removed, whitespace collapsed), settingsRaw (comments removed, lines kept) } */
export function keys(t) {
  const pick = (rel) => (t.win.find((f) => f.rel === rel) || { code: '' }).code;
  const handler = pick(HANDLER_F), folder = pick(FOLDER_F), sfo = pick(SFO_F), rules = t.rules;
  const r = {};

  /* w1 */
  r.w1 = body(handler, 'protected override WebView2 CreatePlatformView()') === '{ WebViewStoreFolder.ensure(); return base.CreatePlatformView(); }';

  /* w2 */
  const setUp = body(folder, 'private static string setUp()');
  const iDir = setUp.indexOf('Directory.CreateDirectory(folder);'), iOwn = setUp.indexOf('guard.own(folder);');
  r.w2 = setUp !== '' && iDir > 0 && iOwn > iDir && count(folder, 'guard.own(') === 1 && count(setUp, 'guard.own(') === 1
    && setUp.includes('catch (Exception ex) { Environment.SetEnvironmentVariable(WebViewStoreRules.Variable, null); return WebViewStoreRules.failedLine(ex); }');

  /* w3 */
  const ensure = body(folder, 'public static void ensure()');
  const allWin = t.win.map((f) => f.code).join(' ');
  r.w3 = ensure.includes('bool on = WinStoreFlags.WinStoreFolder;') && count(ensure, 'WinStoreFlags.WinStoreFolder') === 1
    && ensure.includes('Logging.info(on ? setUp() : WebViewStoreRules.lineOld);')
    && ensure.includes('inUse = on || Environment.GetEnvironmentVariable(WebViewStoreRules.Variable) == null ? WebViewStoreRules.oldStore(AppContext.BaseDirectory) : null;')
    && count(ensure, 'setUp(') === 1 && count(folder, 'setUp(') === 2 && !ensure.includes('own(')
    && count(allWin, 'SetEnvironmentVariable') === 2 && count(folder, 'SetEnvironmentVariable') === 2
    && count(folder, 'v => Environment.SetEnvironmentVariable(WebViewStoreRules.Variable, v)') === 1 && count(setUp, 'Environment.SetEnvironmentVariable(WebViewStoreRules.Variable, null)') === 1;

  /* w4 */
  const readId = body(folder, 'private static string? readIdFile()');
  const folderCalls = calls(folder, 'WebViewStoreRules.folder(');
  r.w4 = count(folder, 'private static string idFile => Path.Combine(Config.spixiUserFolder, WebViewStoreRules.IdFileName);') === 1
    && count(folder, 'idFile') >= 2 && count(folder, 'Config.spixiUserFolder') === 1
    && folderCalls.length === 2 && folderCalls.every((c) => c.args === 'localAppData, readIdFile() ?? writeNewId()' || c.args === 'localAppData, readIdFile()')
    && readId === '{ try { using var fs = new FileStream(idFile, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete); byte[] buf = new byte[WebViewStoreRules.IdMaxBytes]; return fs.Length <= WebViewStoreRules.IdMaxBytes ? WebViewStoreRules.readId(System.Text.Encoding.UTF8.GetString(buf, 0, fs.ReadAtLeast(buf, buf.Length, false))) : null; } catch (Exception e) when (e is FileNotFoundException || e is DirectoryNotFoundException) { return null; } }'
    && count(allWin, 'WebViewStoreRules.folder(') === 2
    && count(folder, 'File.ReadAllText(') === 0 && count(folder, 'WebViewStoreRules.readId(') === 1 && count(allWin, 'new FileStream(idFile') === 1
    && body(folder, 'private static string writeNewId()').includes('WebViewStoreRules.newId(System.Security.Cryptography.RandomNumberGenerator.GetBytes(16))');

  /* w5 */
  let starts = 0, outside = 0;
  for (const f of t.win) {
    const spans = calls(f.code, 'WebViewStoreFolder.launch(');
    for (const s of calls(f.code, 'Process.Start(')) { starts++; if (!spans.some((l) => s.at > l.at && s.at < l.end)) outside++; }
  }
  r.w5 = starts >= 1 && outside === 0 && sfo.includes('Platforms.Windows.WebViewStoreFolder.launch(() => Process.Start(')
    && count(folder, 'public static void launch(Action start) => guard.launch(start);') === 1;

  /* w6 */
  r.w6 = count(handler, 'try { core.LaunchingExternalUriScheme -= Core_LaunchingExternalUriScheme; if (WebViewStoreFolder.owned) core.LaunchingExternalUriScheme += Core_LaunchingExternalUriScheme; } catch (Exception) { }') === 1
    && count(handler, 'LaunchingExternalUriScheme +=') === 1 && count(handler, 'LaunchingExternalUriScheme -=') === 1
    && count(handler, 'private void Core_LaunchingExternalUriScheme(object? sender, CoreWebView2LaunchingExternalUriSchemeEventArgs args) => args.Cancel = true;') === 1;

  /* w7 */
  const wipeBody = body(t.settingsRaw, 'private void wipeEverything()');
  const wipeLines = wipeBody.split('\n').filter((l) => l.includes('WebViewStoreWipe.run();'));
  const wipeOther = body(folder, 'public static void wipeOtherStores()');
  r.w7 = count(t.settingsRaw, 'WebViewStoreWipe.run();') === 1 && count(t.settingsRaw, 'WebViewStoreWipe') === 1
    && wipeLines.length === 1 && wipeLines[0].includes('try { IxianHandler.balances.Clear(); }')
    && wipeBody.indexOf('ws.deleteWallet()') > 0 && wipeBody.indexOf('WebViewStoreWipe.run();') > wipeBody.indexOf('ws.deleteWallet()')
    && body(rules, 'internal static void run()') === '{ #if WINDOWS global::Spixi.Platforms.Windows.WebViewStoreFolder.wipeOtherStores(); #endif }'
    && count(folder, 'Directory.Delete(') === 1 && count(wipeOther, 'Directory.Delete(path, true)') === 1
    && count(folder, 'foreach (string path in WebViewStoreRules.wipeTargets(') === 1
    && wipeOther.includes('foreach (string path in WebViewStoreRules.wipeTargets(inUse, guard.Owned ?? WebViewStoreRules.folder(localAppData, readIdFile()), WebViewStoreRules.oldStore(AppContext.BaseDirectory), localAppData, AppContext.BaseDirectory, true)) { try { if (Directory.Exists(path)) Directory.Delete(path, true); }')
    && wipeOther.indexOf('foreach (string path in WebViewStoreRules.wipeTargets(') < wipeOther.indexOf('Directory.Delete(path, true)');

  /* w8 */
  r.w8 = TEST_NAMES.every((n) => count(t.tests, '[TestMethod] public void ' + n + '()') === 1)
    && t.csproj.includes('<Compile Include="../../Spixi/Utils/WebViewStoreRules.cs" />');

  /* w9 */
  const wf = body(t.flags, 'public static class WinStoreFlags');
  r.w9 = count(t.flags, 'class WinStoreFlags') === 1 && wf.includes('public const string WinStoreFolderKey = "flagWinStoreFolder";')
    && wf.includes('private static int state = -1;') && count(wf, 'Preferences.Default.Get(WinStoreFolderKey, 1)') === 1
    && wf.includes('return S16PassRules.effectiveFlag(Preferences.Default.Get("devMode", false), Preferences.Default.Get(WinStoreFolderKey, 1)) ? 1 : 0;')
    && wf.includes('catch (Exception) { return 1; }') && count(wf, 'Logging.info(flagsLine(state))') === 1
    && wf.includes('public static string flagsLine(int b) => "[FLAGS] winstore folder=" + (b & 1);');

  /* w10 */
  const WIPE_LOG = '"wipe: page store threw: " + ex.GetType().Name';
  const logArgs = calls(folder, 'Logging.info(').concat(calls(folder, 'Logging.error('), calls(folder, 'Logging.warn('), calls(folder, 'Logging.warning('));
  const logOk = (a) => a === WIPE_LOG || (a !== null && a.replace(/\bon\b|setUp\(\)|WebViewStoreRules\.(lineOld|lineNew)|[?:\s]/g, '') === '');
  r.w10 = rules.includes('public const string lineNew = "[WVSTORE] folder=new", lineOld = "[WVSTORE] folder=old";')
    && rules.includes('public static string failedLine(Exception ex) => "[WVSTORE] folder=failed (" + ex.GetType().Name + ")";')
    && !rules.includes('.Message') && !folder.includes('.Message') && !rules.includes('Logging')
    && count(folder, 'Logging') === logArgs.length && logArgs.length === 3 && logArgs.every((c) => logOk(c.args))
    && count(folder, 'ex.GetType().Name') === 2;
  return r;
}

const swapIn = (get, put, from, to) => (t) => { const s = get(t); if (s === null || count(s, from) !== 1) return null; return put(t, s.replace(from, to)); };
const swap = (field, from, to) => swapIn((t) => t[field], (t, s) => ({ ...t, [field]: s }), from, to);
const swapWin = (rel, from, to) => swapIn((t) => { const f = t.win.find((x) => x.rel === rel); return f ? f.code : null; },
  (t, s) => ({ ...t, win: t.win.map((x) => (x.rel === rel ? { rel, code: s } : x)) }), from, to);
/* one mutation per key; each must turn EXACTLY its key red */
export const BREAKS = [
  { key: 'w1', why: 'CreatePlatformView calls base first, ensure() after', make: swapWin(HANDLER_F, '{ WebViewStoreFolder.ensure(); return base.CreatePlatformView(); }', '{ var v = base.CreatePlatformView(); WebViewStoreFolder.ensure(); return v; }') },
  { key: 'w2', why: 'guard.own(folder) before Directory.CreateDirectory(folder)', make: swapWin(FOLDER_F, 'Directory.CreateDirectory(folder); guard.own(folder);', 'guard.own(folder); Directory.CreateDirectory(folder);') },
  { key: 'w3', why: 'the OFF branch of ensure() calls setUp()', make: swapWin(FOLDER_F, 'on ? setUp() : WebViewStoreRules.lineOld', 'on ? setUp() : setUp()') },
  { key: 'w4', why: 'the text of the id file goes to folder( directly', make: swapWin(FOLDER_F, 'WebViewStoreRules.folder(localAppData, readIdFile() ?? writeNewId())', 'WebViewStoreRules.folder(localAppData, File.ReadAllText(idFile))') },
  { key: 'w5', why: 'a second Process.Start outside launch( in SFileOperations', make: swapWin(SFO_F, 'public static void open(string filepath) {', 'public static void open(string filepath) { Process.Start("x");') },
  { key: 'w6', why: 'the external-scheme handler sets args.Cancel = false', make: swapWin(HANDLER_F, 'CoreWebView2LaunchingExternalUriSchemeEventArgs args) => args.Cancel = true;', 'CoreWebView2LaunchingExternalUriSchemeEventArgs args) => args.Cancel = false;') },
  { key: 'w7', why: 'a Directory.Delete(localAppData, true) added to the wipe', make: swapWin(FOLDER_F, 'Directory.Delete(path, true);', 'Directory.Delete(path, true); Directory.Delete(localAppData, true);') },
  { key: 'w8', why: 'the Compile line of WebViewStoreRules.cs dropped from csh.csproj', make: swap('csproj', '<Compile Include="../../Spixi/Utils/WebViewStoreRules.cs" />', '') },
  { key: 'w9', why: 'the key\'s absent value is 0', make: swap('flags', 'Preferences.Default.Get(WinStoreFolderKey, 1)', 'Preferences.Default.Get(WinStoreFolderKey, 0)') },
  { key: 'w10', why: 'setUp logs the folder (a path)', make: swapWin(FOLDER_F, 'inUse = folder; return WebViewStoreRules.lineNew;', 'inUse = folder; Logging.info(folder); return WebViewStoreRules.lineNew;') },
];

const NAMES = { w1: 'order', w2: 'last-step', w3: 'off-sets-nothing', w4: 'id-path', w5: 'launch', w6: 'cancel', w7: 'wipe', w8: 'harness', w9: 'switch', w10: 'off-is-old' };
const TEXT = {
  w1: 'CreatePlatformView is exactly `WebViewStoreFolder.ensure(); return base.CreatePlatformView();` (the variable is set before any WebView2 environment)',
  w2: 'setUp makes the folder, THEN guard.own(folder) (the variable LAST; the one `guard.own(` of the file); its catch removes the variable',
  w3: 'the switch OFF branch of ensure() is the line `lineOld` with no setUp; OFF with a variable not ours → inUse null; SetEnvironmentVariable only in the guard\'s lambda and setUp\'s catch (all Windows C#)',
  w4: 'the id file is Config.spixiUserFolder + IdFileName; only `readIdFile() ?? writeNewId()` / `readIdFile()` reaches folder(; a read only up to IdMaxBytes, through readId, with no catch',
  w5: 'every Process.Start( under Spixi/Platforms/Windows/ is inside WebViewStoreFolder.launch(; launch delegates to guard.launch(start)',
  w6: 'the external-scheme handler is subscribed only when the variable is ours (after an unconditional -=), and its body is `args.Cancel = true`',
  w7: 'one `WebViewStoreWipe.run();` in wipeEverything, after the wallet delete (the balances line); run() calls only wipeOtherStores() under #if WINDOWS; the one Directory.Delete takes a path of wipeTargets',
  w8: 'the csh rows of the rules, the guard and the switch exist (WebViewStoreTests.cs) and csh.csproj compiles the REAL WebViewStoreRules.cs',
  w9: 'WinStoreFlags: the key flagWinStoreFolder, absent = ON (Get(…, 1)), dev-only 0 through effectiveFlag, a throwing store = ON, the one [FLAGS] winstore line',
  w10: 'the fixed log words (lineOld / lineNew / failedLine with the exception TYPE only) and no Logging call that takes a path or the id',
};

export default async function ({ ok, root, stripCode, readFileSync, readdirSync, existsSync, join }) {
  const read = (rel) => (existsSync(join(root, rel)) ? readFileSync(join(root, rel), 'utf8') : '');
  const walk = (dir) => {
    const out = [];
    for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
      const rel = dir + '/' + e.name;
      if (e.isDirectory()) { if (!/^(bin|obj)$/i.test(e.name)) out.push(...walk(rel)); }
      else if (/\.cs$/i.test(e.name)) out.push(rel);
    }
    return out;
  };
  const win = walk(WIN_DIR).map((rel) => ({ rel, code: norm(stripCode(read(rel))) }));
  const t = {
    win, rules: norm(stripCode(read(RULES_F))), flags: norm(stripCode(read(FLAGS_F))), tests: norm(stripCode(read(TESTS_F))),
    csproj: norm(stripCode(read(CSPROJ_F))), settingsRaw: stripCode(read(SETTINGS_F)),
  };
  const tree = keys(t);
  for (const k of Object.keys(NAMES)) ok(tree[k] === true, 'winstore ' + k + ' ' + NAMES[k] + ': ' + TEXT[k]);
  for (const b of BREAKS) {
    const m = b.make(t);
    if (!m) { ok(false, 'winstore break ' + b.key + ' (' + b.why + '): its anchor is not in the tree once'); continue; }
    const got = keys(m), red = Object.keys(NAMES).filter((k) => got[k] !== true);
    ok(red.join(',') === b.key, 'winstore break ' + b.key + ' (' + b.why + ') turns exactly ' + b.key + ' red — got [' + red.join(',') + ']');
  }
}
