/* revfix12 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix12/breaks.mjs [<break id> ...]
 * ONE temp copy of the tree (node_modules linked, Ixian-Core copied without .git). A CONTROL first (0 red in the pins and the harness). Then per break: ONE
 * replacement in ONE file (`find` stands exactly once), the run, the file put back. The red rows AND their failing keys are exactly `pins`, the red tests
 * exactly `csh` (all of RevFix12Tests). LIMITS: only the breaks written here. */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const CH = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', SE = 'Spixi/Pages/Chat/SingleChatPage.Seen.cs', SG = 'Spixi/Utils/SeenGate.cs', HP = 'Spixi/Pages/Home/HomePage.xaml.cs', MA = 'Spixi/Platforms/Android/MainActivity.cs',
  ST = 'Spixi/Pages/Settings/SettingsPage.xaml.cs', SF = 'Spixi/Pages/Settings/SettingsPage.Forget.cs', CP = 'Spixi/Utils/SpixiContentPage.cs', SC = 'Spixi/Utils/SContacts.cs', SI = 'Spixi/Utils/SharedItems.cs', DI = 'Spixi/Utils/DownloadsIndex.cs',
  WR = 'Spixi/Utils/WipeRest.cs', VC = 'Spixi/VoIP/VoiceClips.cs', SR = 'Spixi/Utils/SafetyRules.cs', IH = 'Spixi/Platforms/iOS/iOSWebViewHandler.cs', IT = 'Spixi/Platforms/iOS/SThumbnail.cs', MT = 'Spixi/Platforms/MacCatalyst/SThumbnail.cs',
  CN = 'Spixi/Pages/Contacts/ContactNewPage.xaml.cs', APP = 'Spixi/App.xaml.cs';
const BREAKS = [
  { id: 'r1a', file: CH, why: 'the wait of a closed page goes on to its end', find: '                    if (isDisposed) return false;   // the page was closed during the wait: no alert, no load\n', replace: '', pins: { r1: ['inTheWait'] } },
  { id: 'r1b', file: CH, why: 'a page that was closed loads and marks', find: '                    if (isDisposed) return;   // closed since: nothing is marked, nothing is sent\n', replace: '', pins: { r1: ['afterTheWait'] } },
  { id: 'r2a', file: CH, why: 'an overlay is never seen', find: '            cameOnScreen();\n#if ANDROID', replace: '#if ANDROID', pins: { r2: ['presented', 'twice'] } },
  { id: 'r2b', file: CH, why: 'the tick does not ask again: a chat opened under a lock stays unread', find: '            seenCheck();\n', replace: '', pins: { r2: ['tick'] } },
  { id: 'r2c', file: CH, why: 'the count goes to zero at a hidden load', find: 'if (!prepend && !entersLater && friend.metaData', replace: 'if (!prepend && friend.metaData', pins: { r2: ['count'] } },
  { id: 'r2d', file: CH, why: 'a hidden row is marked and its receipt goes out', find: '            if (readWaits(message, channel)) return;   // the page is still hidden: the mark and the receipt wait\n', replace: '', pins: { r2: ['receipt'] } },
  { id: 'r2e', file: CH, why: 'a hidden load takes the notifications away', find: 'if (!seenGate.hold("notes", clearSeenNotes)) clearSeenNotes();', replace: 'clearSeenNotes();', pins: { r2: ['notes'] } },
  { id: 'r2f', file: CH, why: 'a message that comes for a hidden chat is not counted', find: '            countUnseenArrival(message);\n', replace: '', pins: { r2: ['arrival'] } },
  { id: 'r2g', file: CH, why: 'the dot counts the chat that is open', find: 'SChatPrefs.unreadTotalForBadge() - ownUnreadWaiting();', replace: 'SChatPrefs.unreadTotalForBadge();', pins: { r2: ['badge'] } },
  { id: 'c1', file: SE, why: 'a hidden page is seen', find: 'seenGate.open(onTheScreen && (closing', replace: 'seenGate.open((closing', pins: { r2: ['open'] }, csh: ['a_hidden_page_marks_nothing_and_the_presented_one_marks_all', 'a_hidden_page_that_is_thrown_away_changes_nothing'] },
  { id: 'c2', file: SE, why: 'a lock does not hold the read', find: '(closing || !isDisposed) && userCanLook)', replace: '(closing || !isDisposed))', pins: { r2: ['open'] }, csh: ['a_chat_that_is_closed_before_the_tick_counts_as_read_when_the_user_saw_it', 'under_a_lock_or_with_the_app_away_it_waits_for_the_user'] },
  { id: 'c3', file: SG, why: 'one row, two receipts', find: 'if (keys.Add(key)) held.Add(step);', replace: 'held.Add(step);', pins: {}, csh: ['a_second_load_while_hidden_sends_one_receipt_and_marks_the_row_that_core_holds'] },
  { id: 'c4', file: SG, why: 'what was held is forgotten when the page is seen', find: 'List<Action> now = held;', replace: 'List<Action> now = new List<Action>();', pins: {}, csh: ['a_chat_that_is_closed_before_the_tick_counts_as_read_when_the_user_saw_it', 'a_hidden_page_marks_nothing_and_the_presented_one_marks_all', 'a_message_that_comes_while_the_page_is_hidden_counts_until_the_page_is_seen', 'a_second_load_while_hidden_sends_one_receipt_and_marks_the_row_that_core_holds', 'a_step_is_held_or_runs_never_both_never_none', 'an_app_that_goes_away_during_the_marks_loses_none', 'under_a_lock_or_with_the_app_away_it_waits_for_the_user'] },
  { id: 'c13', file: SE, why: 'a step that waited asks again if the app is in front', find: '?? message, channel, true));', replace: '?? message, channel));', pins: {}, csh: ['an_app_that_goes_away_during_the_marks_loses_none'] },
  { id: 'c14', file: SE, why: 'a chat that is closed before the tick stays unread', find: '            seenCheck(closing: true);\n', replace: '', pins: { r4: ['hook'] }, csh: ['a_chat_that_is_closed_before_the_tick_counts_as_read_when_the_user_saw_it'] },
  { id: 'c15', file: SE, why: 'a page that is closed can still come on the screen', find: '            if (isDisposed) return;\n', replace: '', pins: { r2: ['open'] }, csh: ['a_hidden_page_that_is_thrown_away_changes_nothing'] },
  { id: 'c16', file: SE, why: 'the dot leaves this chat out for ever', find: '            countWaits = false;\n            clearReactionFlag();', replace: '            clearReactionFlag();', pins: {}, csh: ['a_message_that_comes_while_the_page_is_hidden_counts_until_the_page_is_seen'] },
  { id: 'r2h', file: CH, why: 'a pushed page that comes back marks its last row past the gate', find: 'if (wasSeen) updateMessagesReadStatus();', replace: 'updateMessagesReadStatus();', pins: { r2: ['tick'] } },
  { id: 'c19', file: SE, why: 'a chat that is gone is written again', find: 'if (FriendList.getFriend(friend.walletAddress) == null) return;', replace: '', pins: {}, csh: ['a_chat_that_was_removed_under_the_lock_is_not_written_again'] },
  { id: 'r3d', file: MA, why: 'the time under the lock counts', find: 'tryNavigateToChat(locked ? elapsedMs : ', replace: 'tryNavigateToChat(', pins: { r3: ['android'] } },
  { id: 'r3c', file: MA, why: 'the tries end after 5 s while the lock is still up', find: 'if (locked || elapsedMs <', replace: 'if (elapsedMs <', pins: { r3: ['android'] } },
  { id: 'r3a', file: MA, why: 'a tap opens the chat behind the lock (Android)', find: 'isLockStaging() || (Microsoft.Maui.Controls.Application.Current as App)?.isAppLockActive == true;', replace: 'isLockStaging();', pins: { r3: ['android'] } },
  { id: 'r3b', file: HP, why: 'the start chat opens behind the lock', find: 'SpixiContentPage.isLockStaging() || appLockUp();', replace: 'SpixiContentPage.isLockStaging();', pins: { r3: ['home'] } },
  { id: 'r4a', file: CP, why: 'a closed overlay keeps its photos', find: '                    try { onTornDown(); } catch (Exception ex) { Logging.warn("onTornDown: " + ex.GetType().Name); }\n', replace: '', pins: { r4: ['called', 'afterGuard'], r8: ['typeOnly'] } },
  { id: 'c5', file: SE, why: 'the teardown leaves the photos', find: '            onMain(dropMediaBatch);\n', replace: '', pins: { r4: ['hook'] }, csh: ['the_teardown_drops_the_photos_and_the_grants'] },
  { id: 'r5a', file: SC, why: 'a removed contact leaves its recording', find: 'forget(friend.walletAddress?.ToString() ?? "");   // the kept recording leaves', replace: 'keptMs("");   // the kept recording leaves', pins: { r5: ['contact'] } },
  { id: 'r5b', file: ST, why: 'the history goes, the recordings stay', find: 'arrivals.clear(); forgetChatsInMemory();   // ★ P0 #1155: and every kept arrival · then SettingsPage.Forget.cs\n            /*', replace: 'arrivals.clear();\n            /*', pins: { r5: ['three'] } },
  { id: 'c6', file: VC, why: 'a recording that is stopping is kept after a wipe', find: 'stays = ending.Remove(packets) && packets.Count > 0;', replace: 'stays = packets.Count > 0;', pins: {}, csh: ['a_wipe_takes_all_and_a_recording_that_is_stopping_leaves_no_clip'] },
  { id: 'c7', file: VC, why: 'one removed contact takes every recording', find: 'keptOrder.Where(x => key == null || x == key)', replace: 'keptOrder.Where(x => true)', pins: {}, csh: ['a_removed_chat_takes_its_recording_and_no_other'] },
  { id: 'r6a', file: SF, why: 'the previews stay in memory', find: 'S11MediaRules.offerPreviews.clear, ', replace: '', pins: { r6: ['list'] } },
  { id: 'r6b', file: SI, why: 'a decode that began before the wipe puts its picture back', find: 'if (drops != thumbDrops)', replace: 'if (false)', pins: { r6: ['late'] } },
  { id: 'r6c', file: DI, why: 'a build that runs at the wipe publishes the old senders', find: '                generation++;\n                byPath = new', replace: '                byPath = new', pins: { r6: ['downloads'] } },
  { id: 'r7a', file: ST, why: 'the copies in the cache stay', find: ' forgetCacheCopies();', replace: '', pins: { r7: ['one'] } },
  { id: 'c8', file: WR, why: 'a link in the place of the folder is followed', find: 'folder.Exists && folder.LinkTarget == null', replace: 'folder.Exists', pins: {}, csh: ['a_link_in_the_place_of_a_folder_is_not_followed'] },
  { id: 'c17', file: WR, why: 'a backup that was just shared goes', find: 'if (name == SafetyRules.ShareFolderName && isFreshBackup(entry)) return;', replace: '', pins: {}, csh: ['a_backup_that_was_just_shared_stays_for_the_app_that_reads_it'] },
  { id: 'c18', file: WR, why: 'a shared backup stays for ever', find: ' < TimeSpan.FromMinutes(BackupKeepMinutes)', replace: ' < TimeSpan.MaxValue', pins: {}, csh: ['delete_account_takes_the_two_cache_folders_and_nothing_beside_them'] },
  { id: 'c9', file: WR, why: 'the cache folder itself goes', find: 'new DirectoryInfo(Path.Combine(cacheDir, name))', replace: 'new DirectoryInfo(cacheDir)', pins: {}, csh: ['a_backup_that_was_just_shared_stays_for_the_app_that_reads_it', 'a_link_in_the_place_of_a_folder_is_not_followed', 'delete_account_takes_the_two_cache_folders_and_nothing_beside_them'] },
  { id: 'c10', file: WR, why: 'a relative name reaches the working folder', find: ' || !Path.IsPathRooted(cacheDir)', replace: '', pins: {}, csh: ['no_cache_folder_or_a_relative_one_deletes_nothing'] },
  { id: 'r8a', file: CN, why: 'the text of an exception is in the log', find: '"viewcontact failed: " + ex.GetType().Name', replace: '"viewcontact failed: " + ex.Message', pins: { r8: ['typeOnly'] } },
  { id: 'r8b', file: ST, why: 'a wipe logs a path', find: '"wipe: history threw: " + ex.GetType().Name', replace: '"wipe: history threw: " + ex', pins: { r8: ['wipes'] } },
  { id: 'r8c', file: CP, why: 'a full path is in the log', find: 'DID NOT WRITE " + html_file_name', replace: 'DID NOT WRITE " + localized_file_path', pins: { r8: ['noPath'] } },
  { id: 'r9c', file: APP, why: 'a return never takes the cover away', find: '        if (!isLockScreenActive)\n        {\n            SpixiContentPage.hidePrivacyShield();\n        }\n', replace: '', pins: { r9: ['back'] } },
  { id: 'r9a', file: CP, why: 'the look of 8 s does not ask if the app is in front', find: '                    if (!App.isInForeground) { armPrivacyShieldSafety(); return; }', replace: '                    ', pins: { r9: ['away', 'looksAgain'] } },
  { id: 'r9b', file: CP, why: 'the look stops while the app is away: a cover that a return did not take stays for good', find: 'if (!App.isInForeground) { armPrivacyShieldSafety(); return; }', replace: 'if (!App.isInForeground) return;', pins: { r9: ['away', 'looksAgain'] } },
  { id: 'c11', file: SR, why: 'a name of fillers shows as an empty name', find: 'if (isBlank(v)) all[i] = new Rune(\' \');', replace: '', pins: {}, csh: ['a_name_that_shows_nothing_gives_the_address', 'signs_that_show_nothing_leave_a_name'] },
  { id: 'c12', file: SR, why: 'a family emoji falls apart', find: 'joiner ? !after', replace: 'joiner ? true || !after', pins: {}, csh: ['SafetyRulesTests.dialog_name_and_confirm_line', 'emoji_and_scripts_with_joiners_stay_as_they_are'] },
  { id: 'r10a', file: SR, why: 'the harness rule is not the one that the questions use', find: 'return s.Length > 0 ? s : cleanDialogText(fallback);', replace: 'return raw ?? fallback ?? "";', pins: { r10: ['fallback'] }, csh: null },
  { id: 'r11', file: IH, why: 'the camera gate does not ask for the WebView of the scan page', find: 'if (!SPIXI.ScanPage.isScanWebView(_owner.mediaOwner())) return "not-the-scan-page";', replace: '', pins: { r11: ['asks', 'before'] } },
  { id: 'r12a', file: IT, why: 'the iPhone preview does not ask the size', find: 'props = src.GetProperties(0);   // the header first, as makeViewerJpeg: no decode above ~100 MP\n                if (props != null &&', replace: 'props = src.GetProperties(0);\n                if (false && props != null &&', pins: { r12: ['ios'] } },
  { id: 'r12b', file: MT, why: 'the Mac preview does not ask the size', find: 'props = src.GetProperties(0);   // the header first, as makeViewerJpeg: no decode above ~100 MP\n                if (props != null &&', replace: 'props = src.GetProperties(0);\n                if (false && props != null &&', pins: { r12: ['mac'] } },
];
const wanted = process.argv.slice(2), sel = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;
if (sel.length !== (wanted.length || BREAKS.length)) { console.error('breaks: unknown break id'); process.exit(2); }
const top = mkdtempSync(join(tmpdir(), 'revfix12-')), copy = join(top, 'spixi');
process.on('exit', () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } });
const files = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], { cwd: tree, encoding: 'utf8', maxBuffer: 1 << 28 }).stdout.split('\0').filter(Boolean);
for (const f of files) { mkdirSync(dirname(join(copy, f)), { recursive: true }); try { cpSync(join(tree, f), join(copy, f)); } catch (e) { /* deleted in the work tree */ } }
symlinkSync(join(tree, 'node_modules'), join(copy, 'node_modules'));
cpSync(resolve(tree, '..', 'Ixian-Core'), join(top, 'Ixian-Core'), { recursive: true, dereference: true, filter: (p) => !/[\\/](\.git|bin|obj)([\\/]|$)/.test(p) });
const run = (a) => { const r = spawnSync('node', a, { cwd: copy, encoding: 'utf8', maxBuffer: 1 << 28 }); return (r.stdout || '') + (r.stderr || ''); };
const pins = () => { const out = run(['scripts/run-pins.mjs', 'pins-revfix12/a-cs']), red = {};
  if (!/RESULT pass=\d+ fail=\d+/.test(out)) return { ERROR: [out.slice(-300)] };
  for (const l of out.split('\n')) { const m = /✗.*★ revfix12 (r\d+) .*failing: (\[.*\])\s*$/.exec(l); if (m) red[m[1]] = JSON.parse(m[2]).sort(); } return red; };
const csh = () => { const out = run(['scripts/run-csh.mjs']); if (!/CSH pass=\d+ fail=\d+/.test(out)) return ['ERROR ' + out.slice(-300)];
  return out.split('\n').filter((l) => /^\s+✗/.test(l)).map((l) => (/✗ ([\w.]+)/.exec(l) || ['', l])[1].replace('RevFix12Tests.', '')).sort(); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), order = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, [...o[k]].sort()]));
let bad = 0;
const c0 = pins(), c1 = csh();
if (!same(c0, {}) || !same(c1, [])) { console.log('CONTROL RED ' + JSON.stringify(c0) + JSON.stringify(c1)); process.exit(1); }
console.log('control green');
for (const b of sel) {
  const at = join(copy, b.file), raw = readFileSync(at, 'utf8'), crlf = raw.includes('\r\n'), old = raw.replace(/\r\n/g, '\n');
  if (old.split(b.find).length !== 2) { console.log('✗ ' + b.id + ' find stands ' + (old.split(b.find).length - 1) + ' times'); bad++; continue; }
  const next = old.replace(b.find, () => b.replace);
  writeFileSync(at, crlf ? next.replace(/\n/g, '\r\n') : next);
  const p = order(pins()), k = b.csh !== undefined ? csh() : [];
  writeFileSync(at, raw);
  const good = same(p, order(b.pins)) && (b.csh === null || same(k, [...(b.csh || [])].sort()));
  if (!good) bad++;
  console.log((good ? '✓ ' : '✗ ') + b.id + ' ' + b.why + ' → ' + JSON.stringify(p) + (k.length ? ' csh ' + JSON.stringify(k) : ''));
}
console.log('breaks: ' + (sel.length - bad) + ' of ' + sel.length + ' as planned');
process.exit(bad ? 1 : 0);
