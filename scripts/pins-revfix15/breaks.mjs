/* revfix15 — the deliberate-break runner. BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix15/breaks.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A control first: 0 red. Per break: one replacement in one file (`find` stands
 * exactly once), the run, the file put back.
 *   'csh'  — scripts/run-csh.mjs; the red tests are exactly `red` (RevFix15Tests; a test of another class with its class)
 *   'pins' — pins-revfix15/a-cs and the row c3 of pins-ag4/a-cs: the red rows and their failing keys are exactly `red`
 *   'net'  — wipe-net-run.mjs: the cases that are WRONG are exactly `red`
 *   'keys' — pins-revfix2/keycover-run.mjs: the red rows of the three arms are exactly `red` ("WINDOWS 22 25")
 * Exit 0 only when the control and every selected break are as planned. LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const KC = 'Spixi/Utils/SpixiContentPage.KeyCover.cs', CP = 'Spixi/Utils/SpixiContentPage.cs', APP = 'Spixi/App.xaml.cs', LP = 'Spixi/Pages/Launch/LockPage.xaml.cs', NP = 'Spixi/Meta/SNotificationPrefs.cs', SG = 'Spixi/Utils/SeenGate.cs', ND = 'Spixi/Meta/Node.cs';
const WR = 'Spixi/Utils/WipeRest.cs', ST = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', MS = 'Spixi/MiniApps/MiniAppStorage.cs', AD = 'Spixi/Meta/SAppDeclines.cs', LS = 'Spixi/Meta/SLocalOnlyStore.cs', VO = 'Spixi/VoIP/VoIPManager.cs', IOS = 'Spixi/Platforms/iOS/SPushService.cs', MAC = 'Spixi/Platforms/MacCatalyst/SPushService.cs';
const make = (kind) => (id, file, why, find, replace, red) => ({ id, kind, file, why, find, replace, red }), csh = make('csh'), net = make('net'), pin = make('pins'), keys = make('keys');
const OWN = 'a_row_of_the_app_goes_when_its_own_chat_is_read', PUSH = 'a_row_of_the_push_provider_says_who_wrote_and_not_where', UNK = 'a_row_whose_chat_is_not_known_goes_only_when_nothing_is_unread', EARLY = 'nothing_goes_before_the_messages_and_the_contacts_are_there';
const THREE = 'the_three_folders_are_emptied_and_nothing_beside_them', FAILS = 'one_folder_that_fails_stops_no_other_one', APPS = 'what_a_mini_app_stored_is_gone_from_memory_and_is_not_written_again', RULE = 'RevFix6Tests.only_the_notices_of_a_chat_that_was_read_go';
const OLD = 'PeerRowsTests.a_preference_of_an_older_version_moves_into_the_local_only_file', LOST = 'PeerRowsTests.an_old_list_is_not_lost_when_the_file_cannot_be_written';

const BREAKS = [
  /* the keys */
  keys('k-modal', KC, 'a modal lock covers no page and has no keys of its own', 'LockPage? modalLock() => rootNavigation?.ModalStack.LastOrDefault() as LockPage;', 'LockPage? modalLock() => null;', ['WINDOWS 8 11 22 23 24 32 33']),
  keys('k-owner', KC, 'the lock shown in place counts, a modal one does not', 'Page? front = rootNavigation?.ModalStack.LastOrDefault() ?? shown?.target', 'Page? front = shown?.target', ['WINDOWS 23 24 32 33']),
  keys('k-loads', KC, 'a lock that still loads has the keys', ' && lockPage.hasWebUi() ? lockPage', ' ? lockPage', ['WINDOWS 29']),
  keys('k-stages', KC, 'the lock counts as staging until its push ended', 'if (staging != null && staging.target == modal) staging = null;', '', ['WINDOWS 23 32']),
  keys('k-again', KC, 'the caret is not brought back into the page', 'if (rest != null) { rest.IsTabStop = true; rest.Focus(Microsoft.UI.Xaml.FocusState.Programmatic); }', '', ['WINDOWS 23 24 27 30 32']),
  keys('k-panel', KC, 'the panel of the lock stays a tab stop', 'if (rest != null) rest.IsTabStop = false;', '', ['WINDOWS 23']),
  keys('k-alert', KC, 'an alert over the lock loses the keys', 'GetOpenPopupsForXamlRoot(web.XamlRoot).Count > 0) return;', 'GetOpenPopupsForXamlRoot(web.XamlRoot).Count > 9) return;', ['WINDOWS 28']),
  keys('k-under', KC, 'the lock under a modal lock is not covered', '(modal == null ? shown?.stage : null)', 'shown?.stage', ['WINDOWS 11']),
  keys('k-pages', KC, 'only the page with the stage is covered', 'pagesOnScreen(rootNavigation!).Where(p => p != modal || staging != null)', 'pagesOnScreen(rootNavigation!).Where(p => p == null)', ['WINDOWS 7 8 22 24 32 33']),
  keys('k-cold', KC, 'the lock of a cold start is not seen', ' ?? rootNavigation?.NavigationStack.LastOrDefault();', ';', ['WINDOWS 30']),
  keys('k-back', KC, 'the page of before gets its caret again and again', '            keyCoverBack = null;\n', '', ['ANDROID 26', 'WINDOWS 26']),
  keys('k-below', KC, 'a modal lock under a lock that loads keeps its keys', '.Where(p => p != modal || staging != null)', '.Where(p => p != modal)', ['WINDOWS 32']),
  pin('k-elsewhere', KC, 'a phone covers the pages under a modal lock too', 'private static LockPage? modalLock() => null;', 'private static LockPage? modalLock() => rootNavigation?.ModalStack.LastOrDefault() as LockPage;', { k1: ['others'] }),
  pin('k-list', CP, 'the modal pages are not in the list', 'oh }.Concat(nav.ModalStack)', 'oh }', { k1: ['pages'] }),
  pin('k-window', APP, 'the window does not tell', '            window.Activated += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover(true));\n', '', { k2: ['askers', 'keysOnly', 'window'] }),
  pin('k-now', APP, 'the keys move inside the event', 'window.Activated += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover(true));', 'window.Activated += (s, e) => SpixiContentPage.syncKeyCover(true);', { k2: ['window'] }),
  pin('k-popped', APP, 'nobody asks after the pop', '            window.ModalPopped += (s, e) => Dispatcher.Dispatch(() => SpixiContentPage.syncKeyCover());\n', '', { k2: ['askers', 'keysOnly', 'window'] }),
  pin('k-more', APP, 'something else hangs on the active window', 'window.Activated += (s, e) => Dispatcher', 'window.Activated += (s, e) => isInForeground = true; window.Activated += (s, e) => Dispatcher', { k2: ['keysOnly', 'window'] }),
  pin('k-lock', LP, 'the lock page does not ask', '                syncKeyCover(true);   // no prompt comes', '                // no prompt comes', { k2: ['askers', 'lock'] }),
  /* Delete account */
  csh('w-chats', WR, 'the chats stay', '{ "Chats", "Voice", "AppsStorage" }', '{ "Voice", "AppsStorage" }', [THREE, FAILS]),
  csh('w-voice', WR, 'the own recordings stay', '{ "Chats", "Voice", "AppsStorage" }', '{ "Chats", "AppsStorage" }', [THREE, FAILS]),
  csh('w-apps', WR, 'the data of the mini apps stays', '{ "Chats", "Voice", "AppsStorage" }', '{ "Chats", "Voice" }', [THREE, FAILS, APPS]),
  csh('w-more', WR, 'the downloads go too', '"Voice", "AppsStorage" }', '"Voice", "AppsStorage", "Downloads" }', [THREE]),
  csh('w-one', WR, 'one failure ends the folder', 'beforeDelete?.Invoke(entry.FullName);', 'try { beforeDelete?.Invoke(entry.FullName); } catch (Exception) { Array.Clear(entries); throw; }', [FAILS]),
  csh('w-root', WR, 'the folder itself goes', 'foreach (string name in AccountFolders) empty(Path.Combine(userFolder, name), _ => false, failed);', 'foreach (string name in AccountFolders) { empty(Path.Combine(userFolder, name), _ => false, failed); attempt(() => Directory.Delete(Path.Combine(userFolder, name)), failed); }', [THREE, FAILS, APPS]),
  csh('w-memory', MS, 'the copy in memory stays', '                appDataCache.Clear();\n', '', [APPS]),
  csh('w-waits', MS, 'what waits is written after the wipe', '                    return;   // nothing waits: forget() ran since the loop looked\n', '', [APPS]),
  pin('w-early', ST, 'the folders go before the contacts are cleared', '            try { FriendList.clear(); } catch (Exception ex) { Logging.error("wipe: friend list threw: " + ex.GetType().Name); }\n', '', { w1: ['order'] }),
  pin('w-call', ST, 'Delete account does not empty them', '            WipeRest.accountFolders(Config.spixiUserFolder, () => Node.MiniAppStorage.forget(), type => Logging.error("wipe: an account folder threw: " + type));\n', '', { w1: ['once', 'order'] }),
  pin('w-forget', ST, 'the storage of the mini apps is not told', '() => Node.MiniAppStorage.forget()', '() => { }', { w1: ['once', 'order'] }),
  csh('w-before', WR, 'the copy in memory goes only after the folders', '        attempt(forget, failed);\n        foreach', '        foreach', [FAILS, APPS]),
  csh('w-after', WR, 'the copy in memory goes only before the folders', ' _ => false, failed);\n        attempt(forget, failed);', ' _ => false, failed);', [FAILS, APPS]),
  net('w-ends', ST, 'the wipe starts a thread that stays', '            try { NetworkClientManager.pause(); }', '            new System.Threading.Thread(() => System.Threading.Thread.Sleep(-1)).Start(); try { NetworkClientManager.pause(); }', ['the process ends by itself after the wipe and the stop']),
  net('w-nostream', ST, 'the stream clients go on', 'try { StreamClientManager.pause(); }', 'try { }', ['the wipe pauses both client managers, and does not wait']),
  pin('w-pause', ST, 'the network clients are cut and not paused', 'try { NetworkClientManager.pause(); }', 'try { NetworkClientManager.isolate(); }', { w3: ['pause'] }),
  pin('w-only', ND, 'another network call of Core', '            NetworkUtils.resumeNetworkOperations();\n', '            NetworkUtils.resumeNetworkOperations(); NetworkUtils.reconnect(false);\n', { w3: ['only', 'resume'] }),
  pin('w-resume', ND, 'a connect resumes nothing', '            NetworkUtils.resumeNetworkOperations();\n', '', { w3: ['resume'] }),
  /* the notices */
  csh('n-call', SG, 'a missed call goes', '!call && unread == 0', 'unread == 0', [RULE]),
  csh('n-unread', SG, 'the row of an unread chat goes', '!call && unread == 0 && (', '!call && (', [OWN, PUSH, UNK, RULE]),
  csh('n-request', SG, 'the row of a contact request goes', '(!known || approved)', '(!known || known)', [OWN, PUSH, RULE]),
  csh('n-gone', SG, 'the row of a contact who is gone stays for ever', '(!known || approved)', 'approved', [RULE, OWN, UNK]),
  csh('n-stranger', NP, 'a row of the provider with no contact goes at once', 'if (pushedAt != null) unread = f == null ? FriendList.getUnreadMessageCount()', 'if (pushedAt != null) unread = f == null ? 0', [UNK]),
  csh('n-group', NP, 'a group with him does not count', ': unread + FriendList.friends', ': unread + 0 * FriendList.friends', [PUSH]),
  csh('n-groups', NP, 'each unread group counts', ' && g.users?.hasUser(f.walletAddress) == true)', ')', [PUSH]),
  csh('n-ours', NP, 'a group counts for a row of the app too', 'if (pushedAt != null) unread = f == null', 'if (true) unread = f == null', [OWN, PUSH]),
  csh('n-fetch', NP, 'a push goes before its message was fetched', ' || pushedAt >= fetchedAt) return false;', ') return false;', [EARLY]),
  csh('n-list', NP, 'every row goes before the contacts are loaded', 'if (call || !FriendList.contactsLoaded ||', 'if (call ||', [EARLY]),
  pin('n-iphone', IOS, 'the iPhone removes each row but a call', 'SPIXI.Meta.SNotificationPrefs.rowGoes(id.StartsWith(CALL_PREFIX, StringComparison.Ordinal), from, pushed == null ? null : (DateTime)n!.Date)', '!id.StartsWith(CALL_PREFIX, StringComparison.Ordinal)', { n1: ['iphone', 'rule'] }),
  pin('n-ownrow', IOS, 'a row of the provider counts as one of the app', 'pushed == null ? null : (DateTime)n!.Date', 'null', { n1: ['iphone'] }),
  pin('n-zero', IOS, 'the first call says that nothing is unread', 'clearNotifications(FriendList.getUnreadMessageCount());', 'clearNotifications(0);', { n1: ['first'] }),
  pin('n-mac', MAC, 'the Mac has a rule of its own', 'SPIXI.Meta.SNotificationPrefs.rowGoes(id.StartsWith(CALL_PREFIX, StringComparison.Ordinal), from, null)', 'from.Length > 0', { n1: ['mac', 'rule'] }),
  pin('n-late', ND, 'the moment is taken after the fetch', 'if (fetched) SNotificationPrefs.fetchedAt = fetchBegan;', 'if (fetched) SNotificationPrefs.fetchedAt = DateTime.UtcNow;', { n2: ['order'] }),
  pin('n-failed', ND, 'a fetch that failed counts', 'if (fetched) SNotificationPrefs.fetchedAt = fetchBegan;', 'SNotificationPrefs.fetchedAt = fetchBegan;', { n2: ['order'] }),
  /* the declined invites, the message that declines a call */
  csh('d-place', AD, 'the declined invites stay in the preferences', 'CAP, localOnly: true)', 'CAP, localOnly: false)', [OLD, LOST, 'PeerRowsTests.the_three_sets_share_no_entry_and_a_wipe_of_one_leaves_the_others', 'S8RulesTests.declined_store_clear_per_contact', 'S8RulesTests.declined_store_parse_cap_and_wipe']),
  csh('d-stays', LS, 'the preference of before stays', '                        Microsoft.Maui.Storage.Preferences.Default.Remove(key);\n', '', [OLD, LOST, 'S9AuditTests.local_only_store_moves_a_backed_up_preference_once', 'S9FixTests.stores_migrate_out_of_preferences_and_write_deferred']),
  csh('d-lost', LS, 'the preference goes although the file was not written', '                                return old;\n', '', [LOST, 'S9AuditTests.local_only_store_moves_a_backed_up_preference_once']),
  pin('v-hold', VO, 'the message that declines a call does not wait', 'if (!SAgentWork.hold(friend, spixi_message, fm.id)) ', '', { c3: ['decline', 'five'], c7: ['read'] }),
  pin('v-call', VO, 'the call waits for the agent', '            rejectCall(session_id);\n            // rejectCall has its own guards', '            // rejectCall has its own guards', { c3: ['decline'] }),
];

const wanted = process.argv.slice(2), unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
const top = mkdtempSync(join(tmpdir(), 'revfix15-')), copy = join(top, 'spixi');
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
mkdirSync(copy);
{
  const list = spawnSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: tree, maxBuffer: 1 << 28 });
  if (list.status !== 0) { console.error('git ls-files failed: ' + list.stderr); process.exit(2); }
  for (const rel of list.stdout.toString('utf8').split('\0').filter(Boolean)) {
    if (rel === 'node_modules' || rel.startsWith('node_modules/') || !existsSync(join(tree, rel))) continue;
    mkdirSync(dirname(join(copy, rel)), { recursive: true });
    copyFileSync(join(tree, rel), join(copy, rel));
  }
  symlinkSync(realpathSync(join(tree, 'node_modules')), join(copy, 'node_modules'));
  symlinkSync(realpathSync(join(tree, '..', 'Ixian-Core')), join(top, 'Ixian-Core'));
}
const run = (args) => { const r = spawnSync(process.execPath, args, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return String(r.stdout || '') + String(r.stderr || ''); };
const rows = (mod, re) => {
  const out = run(['scripts/run-pins.mjs', '--root', copy, ...mod]);
  if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
  return Object.fromEntries([...out.matchAll(re)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
};
const runners = {
  csh() {
    const out = run(['scripts/run-csh.mjs']);
    if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim().replace('RevFix15Tests.', '')).sort();
  },
  pins: () => rows(['pins-revfix15/a-cs', 'pins-ag4/a-cs'], /^ {2}✗ (?:★ revfix15|ag4) (\w\d) .*failing: (\[[^\]]*\])$/gmu),
  net() {
    const out = run(['scripts/pins-revfix15/wipe-net-run.mjs']);
    if (!/^WIPENET (?!build)/m.test(out)) throw new Error('the network part did not run: ' + out.slice(-800));
    return [...out.matchAll(/^WRONG ([^:\n]*)/gm)].map((m) => m[1]).sort();
  },
  keys() {
    const out = run(['scripts/pins-revfix2/keycover-run.mjs']);
    const arms = out.split(/^(?=(?:WINDOWS|ANDROID|APPLE)$)/m).filter((x) => /^(?:WINDOWS|ANDROID|APPLE)/.test(x));
    if (arms.length !== 3 || /error CS/.test(out) || arms.some((x) => !/KEYCOVER pass=/.test(x))) throw new Error('the key cover did not run: ' + out.slice(-800));
    return arms.map((x) => [/^\w+/.exec(x)[0], ...[...x.matchAll(/^ {2}RED (\w+)/gm)].map((m) => m[1])]).filter((x) => x.length > 1).map((x) => x.join(' '));
  },
};
const sorted = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : Object.fromEntries(Object.keys(red).sort().map((k) => [k, [...red[k]].sort()])));
let controlOk = true;
for (const kind of new Set(selected.map((b) => b.kind))) {
  const red = runners[kind](), none = Object.keys(red).length === 0;
  if (!none) controlOk = false;
  console.log((none ? 'CONTROL: ' : 'CONTROL FAILED: ') + kind + ' red ' + JSON.stringify(red));
}
let good = 0;
for (const b of selected) {
  const file = join(copy, b.file), text = readFileSync(file, 'utf8');
  let verdict = 'ERROR';
  try {
    const n = text.split(b.find).length - 1;
    if (n !== 1) throw new Error('`find` stands ' + n + ' times in ' + b.file);
    writeFileSync(file, text.split(b.find).join(b.replace));
    const got = sorted(runners[b.kind](b.file)), pass = got === sorted(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + sorted(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
