/* revfix6 — the deliberate-break runner (#802). BY HAND, not a pin and not part of the smoke:  node scripts/pins-revfix6/breaks.mjs [<break id> …]
 * One temp copy of the tree (tracked and untracked-not-ignored files; node_modules and ../Ixian-Core linked beside it). A CONTROL runs first on the
 * unedited copy: 0 red. Per break: one replacement in one file (`find` stands exactly once), the run, the file is put back.
 *   kind 'csh'  — scripts/run-csh.mjs; the red tests (Class.method) must be exactly `red`.
 *   kind 'pins' — scripts/run-pins.mjs pins-revfix6/a-cs; the red rows and their failing keys must be exactly `red`.
 * Exit 0 only when the control and every selected break are as planned. A regression that is not written here is not covered. */
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tree = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SE = 'Spixi/Pages/Chat/SingleChatPage.Seen.cs', CH = 'Spixi/Pages/Chat/SingleChatPage.xaml.cs', TH = 'Spixi/Pages/Chat/SingleChatPage.Threads.cs', SG = 'Spixi/Utils/SeenGate.cs', LF = 'Spixi/Utils/SpixiContentPage.Life.cs', CP = 'Spixi/Utils/SpixiContentPage.cs';
const APP = 'Spixi/App.xaml.cs', LG = 'Spixi/App.LockGuard.cs', FM = 'Spixi/Utils/FileMatch.cs', FO = 'Spixi/Meta/SFileOwners.cs', PF = 'Spixi/Utils/PageFiles.cs', TM = 'Spixi/Data/TransferManager.cs', CD = 'Spixi/Pages/Contacts/ContactDetails.xaml.cs';
const FG = 'Spixi/Pages/Settings/SettingsPage.Forget.cs', MAC = 'Spixi/Platforms/MacCatalyst/SPushService.cs', IOS = 'Spixi/Platforms/iOS/SPushService.cs', SR = 'Spixi/Utils/SwitchRowRules.cs', FL = 'Spixi/Utils/SpixiFlags.cs', DEV = 'src/shells/dev.html', ST = 'scripts/csh/StubsRevFix12.cs';
const T = { table: 'the_table_with_the_switch', off: 'the_table_without_the_switch', over: 'what_lies_over_a_page', goes: 'a_page_that_goes_shows_the_chat_again', many: 'many_messages_while_away_each_get_one_receipt_in_order', lock: 'the_return_waits_for_the_decision_about_the_lock',
  again: 'each_time_away_has_its_own_steps', heart: 'a_missed_call_or_a_heart_goes_at_the_next_look', close: 'a_chat_that_closes_counts_as_read_only_when_nothing_lay_over_it', one: 'one_caller_marks_a_row', first: 'the_first_look_is_the_same_with_and_without_the_switch', sw: 'the_switch_and_its_row',
  edit: 'a_file_that_the_user_edited_is_still_his', before: 'a_file_from_before_the_store_gets_its_owner_when_it_is_opened', spell: 'two_spellings_of_one_name_have_one_owner', store: 'the_store_keeps_the_newest_and_no_name', pages: 'the_page_files_are_ours_after_a_start', mac: 'only_the_notices_of_a_chat_that_was_read_go' };
const t = (...n) => n.map((x) => (x.includes('.') ? x : 'RevFix6Tests.' + T[x]));
const csh = (id, file, why, find, replace, red) => ({ id, kind: 'csh', file, why, find, replace, red });
const pin = (id, file, why, find, replace, red) => ({ id, kind: 'pins', file, why, find, replace, red });

const BREAKS = [
  /* the read state */
  csh('c1', SE, 'the lock is not asked', '!userCanLook || SpixiContentPage', '!App.isInForeground || SpixiContentPage', t('heart', 'again', 'lock', 'table')),
  csh('c2', SE, 'a page over the chat is not asked at the arrival', '!userCanLook || SpixiContentPage.isCovered(this))', '!userCanLook)', t('close', 'goes', 'table')),
  csh('c3', SE, 'the tick reads a chat that lies under a page', ' && userCanLook && !covered;', ' && userCanLook;', t('close', 'goes', 'table')),
  csh('c4', SE, 'the tick looks one time only', 'if (again && !SeenNowFlags.On) return;', 'if (again) return;', t('close', 'heart', 'again', 'goes', 'many', 'lock', 'table')),
  csh('c5', SE, 'the switch OFF looks again', 'if (again && !SeenNowFlags.On) return;', '', t('off')),
  csh('c6', SE, 'another thread is read with the one on the page', 'if (!shows(channel)) return false;\n            bool sees', 'bool sees', t('heart', 'table', 'off')),
  csh('c7', SE, 'the decision about the lock is not waited for', 'App.isInForeground && !App.returning', 'App.isInForeground', t('lock', 'table')),
  csh('c8', SE, 'a call or a heart without a row stays', 'steps.InsertRange(0, new Action[] { enteredChat, clearSeenNotes });', '{ }', t('heart', 'goes')),
  csh('c9', SE, 'a chat that lay under a page is read at its close', '(closing ? leftCovered : SpixiContentPage.isCovered(this))', '(!closing && SpixiContentPage.isCovered(this))', t('close')),
  csh('c10', SE, 'two callers mark a row', 'lock (readGate) { if (message.read) return false; return message.read = true; }', 'if (message.read) return false; System.Threading.Thread.Yield(); return message.read = true;', t('one')),
  csh('c11', SG, 'a step that waited runs at each look', '            held = new List<Action>();\n            keys.Clear();\n', '', t('RevFix12Tests.a_step_is_held_or_runs_never_both_never_none', 'heart')),
  csh('c12', SG, 'the second time away holds nothing: a key is used up', '            keys.Clear();\n', '', t('again')),
  csh('c13', SG, 'chat info beside the chat hides it', ' && !(o.column == 2 && wide)', '', t('close', 'table', 'over')),
  csh('c14', SG, 'a pushed page is not one over the chat', 'pushedOver || above', 'above', t('close', 'goes', 'over')),
  csh('c15', SG, 'a page on its way out still hides', '!o.closing && ', '', t('over')),
  csh('c16', SG, 'an absent key is OFF', 'Preferences.Default.Get(Key, 1)', 'Preferences.Default.Get(Key, 0)', t('sw')),
  csh('c18', SE, 'the page under a lock draws its rows again and the count goes to zero', 'seenGate.hold("enter", enteredChat, away())', 'seenGate.hold("enter", enteredChat)', t('table')),
  csh('c19', SE, 'a heart for another thread goes', '(missed || ', '(SReactionFlags.has(friend.walletAddress.ToString()) || ', t('heart')),
  csh('c20', SE, 'what was missed is answered at each tick', 'if (looks) missed = false;', '', t('heart')),
  csh('c21', LF, 'a page that takes the place of the chat gives it a last look', 'bool covered = isCovered(op.target) || ', 'bool covered = ', t('close')),
  csh('c22', LF, 'two pages go together: the lower one counts as looked at', ' || Environment.TickCount64 - lastLeft < 500;', ';', t('close')),
  csh('c17', SG, 'the key of another switch', 'Key = "flagSeenNow"', 'Key = "flagPhoneFont"', t('sw', 'SwitchRowTests.every_name_maps_to_its_key', 'SwitchRowTests.store_only_in_dev_mode_with_a_good_tail', 'SwitchRowTests.table_order_and_keys')),
  /* the files */
  csh('f1', FM, 'only the size says whose it is', ' || SFileOwners.owns(fi.Name, Crypto.hashToString(fm.id))', '', t('before', 'edit', 'store', 'spell')),
  csh('f2', FM, 'an own file or another size gets an owner', '!fm.localSender && full != null && matches(fm, full)', 'full != null', t('before')),
  csh('f3', FO, 'the first writer stays', 'if (!sure && all', 'if (all', t('edit', 'spell')),
  csh('f4', FO, 'an open takes the file from the one that wrote it', 'if (!sure && all', 'if (false && all', t('before')),
  csh('f5', FO, 'the name is in the store', 'Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(leaf.Normalize().ToUpperInvariant())), 0, 12) + "|";', 'leaf.Normalize().ToUpperInvariant() + "|";', t('store')),
  csh('f6', FO, 'a wipe leaves the store', 'lock (gate) SLocalOnlyStore.setDeferred(KEY, null);', 'lock (gate) { }', t('edit')),
  csh('f7', FO, 'a store without an end', 'serialize(all, CAP)', 'serialize(all, int.MaxValue)', t('store')),
  csh('f8', FO, 'two forms of one letter are two names', 'leaf.Normalize().', 'leaf.', t('spell')),
  csh('f9', FO, 'two cases are two names', '.ToUpperInvariant()', '', t('spell')),
  /* the page files */
  csh('p1', PF, 'the size is enough', ' && File.ReadAllBytes(ours).AsSpan().SequenceEqual(File.ReadAllBytes(there))', '', t('pages')),
  csh('p2', PF, 'a link is a file', 'f.LinkTarget == null && f.Length', 'f.Length', t('pages')),
  csh('p3', PF, 'the old file goes before ours is whole', 'File.Delete(fresh);', 'File.Delete(fresh); File.Delete(there);', t('pages')),
  csh('p4', PF, 'a start that ended in the middle stops the next one', '        File.Delete(fresh);\n', '', t('pages')),
  /* the Mac */
  csh('m1', SG, 'an unread chat loses its notice', '!call && unread == 0 && (', '!call && (', t('mac', 'RevFix15Tests.a_row_of_the_app_goes_when_its_own_chat_is_read', 'RevFix15Tests.a_row_of_the_push_provider_says_who_wrote_and_not_where', 'RevFix15Tests.a_row_whose_chat_is_not_known_goes_only_when_nothing_is_unread')),
  csh('m2', SG, 'a contact request loses its notice', '(!known || approved)', '(!known || known)', t('mac', 'RevFix15Tests.a_row_of_the_app_goes_when_its_own_chat_is_read', 'RevFix15Tests.a_row_of_the_push_provider_says_who_wrote_and_not_where')),
  csh('m3', SG, 'a call row goes', '=> !call && unread', '=> unread', t('mac')),
  /* the source text */
  pin('s1', SE, 'the answer for Node leaves the lock out', '!onTheScreen || !userCanLook || Spixi', '!onTheScreen || Spixi', { s1: ['away'] }),
  pin('s2', SE, 'the answer for Node is only the thread', 'bool sees = !away();', 'bool sees = true;', { s1: ['outside'] }),
  pin('s3', SE, 'the count goes to zero at a load under a lock', 'seenGate.hold("enter", enteredChat, away())', 'seenGate.hold("enter", enteredChat)', { s1: ['held'] }),
  pin('s4', TH, 'a thread that comes on the page clears the notices past the gate', '            notesWhenSeen();\n', '            clearSeenNotes();\n', { s1: ['notes'] }),
  pin('s5', SE, 'a heart that came while away stays', 'steps.InsertRange(0, new Action[] { enteredChat, clearSeenNotes });', '{ }', { s1: ['again'] }),
  pin('s6', SE, 'the close does not ask what lay over it', '(closing ? leftCovered : SpixiContentPage.isCovered(this))', 'SpixiContentPage.isCovered(this)', { s1: ['closing'] }),
  pin('s7', LF, 'the stack below the chat counts', 'overlayStack.Skip(at < 0 ? overlayStack.Count : at + 1)', 'overlayStack.Skip(at < 0 ? 0 : at + 1)', { s2: ['body'] }),
  pin('s8', CP, 'a narrow window is not known', '            pinnedWide = wide; List', '            List', { s2: ['wide'] }),
  pin('s9', APP, 'the return is not said', 'base.OnResume(); returnBegins();', 'base.OnResume();', { s3: ['first'] }),
  pin('s10', LG, 'the return ends before the decision', 'returning = true; if (!Dispatcher.Dispatch(() => returning = false)) returning = false;', 'returning = true; returning = false;', { s3: ['posted'] }),
  pin('s11', SE, 'nobody asks for the return', 'App.isInForeground && !App.returning', 'App.isInForeground', { s3: ['asked'] }),
  pin('s12', CH, 'a second way to mark a row', 'message.type != FriendMessageType.requestAdd && claimRead(message))\n            {\n', 'message.type != FriendMessageType.requestAdd && !message.read)\n            {\n                message.read = true;\n', { s4: ['nobodyElse', 'receipt'] }),
  pin('s13', CH, 'a pushed page that comes back marks past the look', 'if (wasSeen && !SeenNowFlags.On) updateMessagesReadStatus();', 'if (wasSeen) updateMessagesReadStatus();', { s4: ['pushed'] }),
  pin('s14', SE, 'the mark is not one step', 'lock (readGate) { if (message.read) return false; return message.read = true; }', 'if (message.read) return false; return message.read = true;', { s4: ['claim'] }),
  pin('s15', FL, 'the switch is not read', '            SeenNowFlags.read();\n', '', { s5: ['init'] }),
  pin('s16', SR, 'no Developer row', ',\n        ("seennow", SeenNowFlags.Key)', '', { s5: ['row'] }),
  pin('s17', SG, 'OFF until it is read', 'On { get; private set; } = true;', 'On { get; private set; }', { s5: ['flag'] }),
  pin('s18', DEV, 'the label does not name the key', 'flagSeenNow (next start)', 'next start', { s5: ['row'] }),
  pin('g1', TM, 'a transfer says nothing', '            if (incoming) SFileOwners.wrote(', '            if (incoming) _ = (', { f1: ['end', 'writers'] }),
  pin('g2', CD, 'chat info opens without the first word', 'if (item.message != null) FileMatch.opened(item.message, item.path); ', '', { f1: ['open'] }),
  pin('g3', FG, 'the wipe forgets the store', 'Meta.SFileOwners.clear, ', '', { f1: ['wipe'] }),
  pin('g4', FO, 'an address in the store', '/** `id` (hex) wrote', 'private static string walletAddress = "";\n    /** `id` (hex) wrote', { f1: ['noAddress'] }),
  pin('p5', APP, 'one that fails stops the others', 'try { PageFiles.put(file, destFile); htmlCopied++; } catch (Exception ex) { htmlFailed = ex; }', 'PageFiles.put(file, destFile); htmlCopied++;', { p1: ['each'] }),
  pin('p6', PF, 'the time of a file is asked again', 'f.LinkTarget == null && f.Length', 'f.LinkTarget == null && f.LastWriteTimeUtc == new FileInfo(ours).LastWriteTimeUtc && f.Length', { p1: ['noStat'] }),
  pin('p7', APP, 'a failure is silent', '            if (htmlFailed != null) throw htmlFailed;\n', '', { p1: ['said'] }),
  pin('p8', APP, 'the time line is in every build', '#if SPIXI_DEV_COEXIST\n                Logging.info("[START] page files', '#if !NOTHING\n                Logging.info("[START] page files', { p1: ['time'] }),
  pin('p9', PF, 'a read-only file is not replaced (Windows)', '        else if (old.Exists) old.Attributes = FileAttributes.Normal;\n', '', { p1: ['put'] }),
  pin('p10', APP, 'a folder that fails stops the others', 'try { copyContents(subdir, destSubdir); } catch (Exception ex) { htmlFailed = ex; }', 'copyContents(subdir, destSubdir);', { p1: ['folder'] }),
  pin('g5', TM, 'a file with no message keeps the old owner', '                SFileOwners.wrote(Path.GetFileName(final_file_path), "", true);', '', { f1: ['first', 'writers'] }),
  pin('s19', LF, 'a page that leaves does not know what lay over it', '        op.target.leftCovered = covered;\n', '', { s1: ['closing'], s2: ['leave'] }),
  pin('m4', MAC, 'the sweep takes all again', '                            if (ids.Count > 0) UNUserNotificationCenter.Current.RemoveDeliveredNotifications(ids.ToArray());', '                            UNUserNotificationCenter.Current.RemoveAllDeliveredNotifications();', { m1: ['all', 'sweep'] }),
  pin('m5', MAC, 'a call row has the name of a message row', '(kind == "call" ? CALL_PREFIX : "") + messageId.ToString(), content', 'messageId.ToString(), content', { m1: ['call'] }),
  pin('m6', IOS, 'the iPhone has another prefix', 'CALL_PREFIX = "call-"', 'CALL_PREFIX = "ring-"', { m1: ['asTheIphone'] }),
  pin('m7', MAC, 'a notice does not say whose it is', '{ (NSString) "fa", (NSString) (data ?? "") }', '{ (NSString) "from", (NSString) (data ?? "") }', { m1: ['from'] }),
];

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !BREAKS.some((b) => b.id === id));
if (unknown.length) { console.error('breaks: unknown break id(s): ' + unknown.join(' ')); process.exit(2); }
const selected = wanted.length ? BREAKS.filter((b) => wanted.includes(b.id)) : BREAKS;

const top = mkdtempSync(join(tmpdir(), 'revfix6-break-'));
const cleanup = () => { try { rmSync(top, { recursive: true, force: true }); } catch (e) { /* best effort */ } };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { cleanup(); process.exit(130); });
const copy = join(top, 'spixi');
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
const runners = {
  csh() {
    const out = run(['scripts/run-csh.mjs']);
    if (!/CSH pass=\d+ fail=\d+/.test(out)) throw new Error('the harness did not run: ' + out.slice(-800));
    return [...out.matchAll(/^ {2}✗ ([^:]*)/gmu)].map((m) => m[1].trim()).sort();
  },
  pins() {
    const out = run(['scripts/run-pins.mjs', '--root', copy, 'pins-revfix6/a-cs']);
    if (!/^RESULT pass=\d+ fail=\d+/m.test(out)) throw new Error('run-pins printed no RESULT line: ' + out.slice(-800));
    return Object.fromEntries([...out.matchAll(/^ {2}✗ ★ revfix6 ([a-z]\d+) .*failing: (\[[^\]]*\])/gmu)].map((m) => [m[1], JSON.parse(m[2]).sort()]));
  },
};
const planned = (red) => JSON.stringify(Array.isArray(red) ? [...red].sort() : red);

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
    const got = JSON.stringify(runners[b.kind]());
    const pass = got === planned(b.red);
    if (pass) good += 1;
    verdict = (pass ? 'red for exactly its reason' : 'MISMATCH, planned ' + planned(b.red)) + ' — red ' + got;
  } catch (e) { verdict = 'ERROR ' + e.message; } finally { writeFileSync(file, text); }
  console.log('BREAK ' + b.id + ' (' + b.why + '): ' + verdict);
}
console.log('\nBREAKS: ' + good + '/' + selected.length + ' red for exactly their reason' + (controlOk ? '' : ' (the control FAILED)'));
process.exit(good === selected.length && controlOk ? 0 : 1);
